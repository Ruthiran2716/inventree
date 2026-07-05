import { useState, useEffect } from 'react';
import {
  Package,
  TrendingUp,
  AlertTriangle,
  Clock,
  DollarSign,
  Truck,
  Warehouse,
  BarChart3,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import { supabase } from '../lib/supabase';
import { StatCard } from '../components/ui/Skeleton';
import { useAppStore } from '../store';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface DashboardStats {
  totalProducts: number;
  totalSuppliers: number;
  stockValue: number;
  lowStockItems: number;
  expiringProducts: number;
  pendingOrders: number;
  todaySales: number;
  budgetUsed: number;
  totalBudget: number;
  inventoryHealthScore: number;
}

interface SalesTrend {
  labels: string[];
  data: number[];
}

interface CategoryBreakdown {
  labels: string[];
  data: number[];
  colors: string[];
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [salesTrend, setSalesTrend] = useState<SalesTrend | null>(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const { setNotificationCount } = useAppStore();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch products count
      const { count: totalProducts } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Fetch suppliers count
      const { count: totalSuppliers } = await supabase
        .from('suppliers')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Fetch inventory with product details for stock value
      const { data: inventoryData } = await supabase
        .from('inventory')
        .select('quantity, products(cost_price)')
        .not('quantity', 'is', null);

      const stockValue = inventoryData?.reduce((sum, item) => {
        const product = Array.isArray(item.products) ? item.products[0] : item.products;
        const costPrice = product?.cost_price || 0;
        return sum + item.quantity * costPrice;
      }, 0) || 0;

      // Fetch low stock items (products below reorder level)
      const { data: lowStockProducts } = await supabase
        .from('products')
        .select('id, name, reorder_level, inventory(quantity)');

      const lowStockItems = lowStockProducts?.filter((product) => {
        const totalStock = product.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0;
        return totalStock < product.reorder_level;
      }).length || 0;

      // Fetch expiring products within 30 days
      const { data: expiringData } = await supabase
        .from('inventory')
        .select('id, expiry_date')
        .not('expiry_date', 'is', null)
        .gt('expiry_date', new Date().toISOString().split('T')[0])
        .lt('expiry_date', new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

      const expiringProducts = expiringData?.length || 0;

      // Fetch pending purchase orders
      const { count: pendingOrders } = await supabase
        .from('purchase_orders')
        .select('*', { count: 'exact', head: true })
        .in('status', ['pending', 'approved', 'ordered']);

      // Fetch today's sales
      const today = new Date().toISOString().split('T')[0];
      const { data: todaySalesData } = await supabase
        .from('sales')
        .select('total_amount')
        .gte('sale_date', `${today}T00:00:00`)
        .lte('sale_date', `${today}T23:59:59`);

      const todaySales = todaySalesData?.reduce((sum, sale) => sum + sale.total_amount, 0) || 0;

      // Fetch budget
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const { data: budgetData } = await supabase
        .from('budget_settings')
        .select('*')
        .eq('month', currentMonth)
        .eq('year', currentYear)
        .maybeSingle();

      const totalBudget = budgetData?.total_budget || 50000;
      const budgetUsed = budgetData?.spent || 0;

      // Calculate inventory health score
      const healthScore = Math.round(
        ((totalProducts! - lowStockItems) / totalProducts!) * 40 + // Stock availability (40%)
        ((totalProducts! - expiringProducts) / totalProducts!) * 30 + // Expiry management (30%)
        ((totalBudget - budgetUsed) / totalBudget) * 30 // Budget management (30%)
      );

      setStats({
        totalProducts: totalProducts || 0,
        totalSuppliers: totalSuppliers || 0,
        stockValue,
        lowStockItems,
        expiringProducts,
        pendingOrders: pendingOrders || 0,
        todaySales,
        budgetUsed,
        totalBudget,
        inventoryHealthScore: healthScore || 75,
      });

      // Fetch sales trend (last 7 days)
      const { data: salesTrendData } = await supabase
        .from('sales')
        .select('total_amount, sale_date')
        .gte('sale_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('sale_date', { ascending: true });

      const salesByDate: Record<string, number> = {};
      for (let i = 6; i >= 0; i--) {
        const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const dateStr = date.toLocaleDateString('en-US', { weekday: 'short' });
        salesByDate[dateStr] = 0;
      }

      salesTrendData?.forEach((sale) => {
        const dateStr = new Date(sale.sale_date).toLocaleDateString('en-US', { weekday: 'short' });
        if (salesByDate[dateStr] !== undefined) {
          salesByDate[dateStr] += sale.total_amount;
        }
      });

      setSalesTrend({
        labels: Object.keys(salesByDate),
        data: Object.values(salesByDate),
      });

      // Fetch category breakdown
      const { data: categoriesData } = await supabase
        .from('categories')
        .select('id, name, color');

      const { data: productCategories } = await supabase
        .from('products')
        .select('category_id')
        .not('category_id', 'is', null);

      const categoryCounts: Record<string, number> = {};
      productCategories?.forEach((p) => {
        if (p.category_id) {
          categoryCounts[p.category_id] = (categoryCounts[p.category_id] || 0) + 1;
        }
      });

      const categoryLabels: string[] = [];
      const categoryValues: number[] = [];
      const categoryColors: string[] = [];

      categoriesData?.forEach((cat) => {
        if (categoryCounts[cat.id]) {
          categoryLabels.push(cat.name);
          categoryValues.push(categoryCounts[cat.id]);
          categoryColors.push(cat.color || '#6366f1');
        }
      });

      setCategoryBreakdown({
        labels: categoryLabels,
        data: categoryValues,
        colors: categoryColors,
      });

      // Fetch unread notifications count
      const { count: unreadCount } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false);

      setNotificationCount(unreadCount || 0);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#9ca3af',
        },
      },
      y: {
        grid: {
          color: 'rgba(156, 163, 175, 0.1)',
        },
        ticks: {
          color: '#9ca3af',
        },
      },
    },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">Welcome to your inventory management dashboard</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <StatCard
          title="Total Products"
          value={stats?.totalProducts || 0}
          icon={Package}
          gradient="gradient-primary"
          loading={loading}
        />
        <StatCard
          title="Total Suppliers"
          value={stats?.totalSuppliers || 0}
          icon={Truck}
          gradient="gradient-accent"
          loading={loading}
        />
        <StatCard
          title="Stock Value"
          value={`$${(stats?.stockValue || 0).toLocaleString()}`}
          icon={DollarSign}
          gradient="gradient-success"
          loading={loading}
        />
        <StatCard
          title="Today's Sales"
          value={`$${(stats?.todaySales || 0).toLocaleString()}`}
          icon={TrendingUp}
          gradient="gradient-warning"
          loading={loading}
        />
      </div>

      {/* Alert Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <div className="glass-card p-4 flex items-center gap-4 hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-warning-500/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-warning-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Low Stock Items</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {loading ? '...' : stats?.lowStockItems}
            </p>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-error-500/10 flex items-center justify-center">
            <Clock className="w-6 h-6 text-error-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Expiring in 30 Days</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {loading ? '...' : stats?.expiringProducts}
            </p>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center">
            <Warehouse className="w-6 h-6 text-primary-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Pending Orders</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {loading ? '...' : stats?.pendingOrders}
            </p>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-success-500/10 flex items-center justify-center">
            <BarChart3 className="w-6 h-6 text-success-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Health Score</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {loading ? '...' : `${stats?.inventoryHealthScore}%`}
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Trend Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Sales Trend</h3>
          {salesTrend && (
            <div className="h-64">
              <Line
                data={{
                  labels: salesTrend.labels,
                  datasets: [
                    {
                      label: 'Sales',
                      data: salesTrend.data,
                      borderColor: '#3b82f6',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      fill: true,
                      tension: 0.4,
                      pointRadius: 4,
                      pointBackgroundColor: '#3b82f6',
                    },
                  ],
                }}
                options={chartOptions}
              />
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Products by Category</h3>
          {categoryBreakdown && categoryBreakdown.data.length > 0 && (
            <div className="h-64 flex items-center justify-center">
              <Doughnut
                data={{
                  labels: categoryBreakdown.labels,
                  datasets: [
                    {
                      data: categoryBreakdown.data,
                      backgroundColor: categoryBreakdown.colors,
                      borderWidth: 0,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        padding: 15,
                        usePointStyle: true,
                        color: '#6b7280',
                      },
                    },
                  },
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Budget Progress */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Monthly Budget</h3>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Spent</span>
            <span className="font-medium text-gray-900 dark:text-white">
              ${(stats?.budgetUsed || 0).toLocaleString()} / ${(stats?.totalBudget || 0).toLocaleString()}
            </span>
          </div>
          <div className="progress-bar">
            <div
              className={`progress-fill ${
                ((stats?.budgetUsed || 0) / (stats?.totalBudget || 1)) > 0.8
                  ? 'bg-error-500'
                  : ((stats?.budgetUsed || 0) / (stats?.totalBudget || 1)) > 0.6
                  ? 'bg-warning-500'
                  : 'bg-success-500'
              }`}
              style={{ width: `${Math.min(((stats?.budgetUsed || 0) / (stats?.totalBudget || 1)) * 100, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 dark:text-gray-400">
              {(((stats?.budgetUsed || 0) / (stats?.totalBudget || 1)) * 100).toFixed(1)}% used
            </span>
            <span className="text-gray-500 dark:text-gray-400">
              ${((stats?.totalBudget || 0) - (stats?.budgetUsed || 0)).toLocaleString()} remaining
            </span>
          </div>
        </div>
      </div>

      {/* Inventory Health */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full gradient-success mb-4">
            <span className="text-3xl font-bold text-white">
              {stats?.inventoryHealthScore || 0}%
            </span>
          </div>
          <h3 className="font-semibold text-gray-900 dark:text-white">Inventory Health Score</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Based on stock levels, expiry rates, and budget usage
          </p>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Quick Stats</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Active Products</span>
              <span className="font-medium text-gray-900 dark:text-white">{stats?.totalProducts || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Active Suppliers</span>
              <span className="font-medium text-gray-900 dark:text-white">{stats?.totalSuppliers || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Stock Turn Rate</span>
              <span className="font-medium text-gray-900 dark:text-white">4.2x</span>
            </div>
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Health Breakdown</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-success-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400">In Stock: {stats?.totalProducts || 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-warning-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Low Stock: {stats?.lowStockItems || 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-error-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Near Expiry: {stats?.expiringProducts || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
