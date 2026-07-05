import { useState, useEffect } from 'react';
import {
  Download,
  Package,
  TrendingUp,
  Truck,
  AlertTriangle,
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
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';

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

interface ReportData {
  topProducts: { name: string; sku: string; quantity: number; revenue: number }[];
  categoryBreakdown: { name: string; value: number; color: string }[];
  warehousePerformance: { name: string; stock: number; value: number }[];
  supplierStats: { name: string; orders: number; onTime: number; value: number }[];
  monthlyTrend: { month: string; revenue: number; cost: number }[];
  stockAlerts: { type: string; count: number; value: number }[];
}

export function Reports() {
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [dateRange, setDateRange] = useState<'30d' | '90d' | '1y'>('30d');
  const toast = useToast();

  useEffect(() => {
    fetchReportData();
  }, [dateRange]);

  const getDateFilter = () => {
    const now = new Date();
    switch (dateRange) {
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      case '90d':
        return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
      case '1y':
        return new Date(now.setFullYear(now.getFullYear() - 1)).toISOString();
    }
  };

  const fetchReportData = async () => {
    try {
      setLoading(true);
      const dateFilter = getDateFilter();

      // Top selling products
      const { data: salesData } = await supabase
        .from('sales')
        .select('product_id, quantity, total_amount, products(name, sku)')
        .gte('sale_date', dateFilter);

      const productSales: Record<string, { name: string; sku: string; quantity: number; revenue: number }> = {};
      salesData?.forEach((sale) => {
        const product = sale.products as unknown as { name: string; sku: string } | null;
        if (!product) return;
        if (!productSales[sale.product_id]) {
          productSales[sale.product_id] = {
            name: product.name,
            sku: product.sku,
            quantity: 0,
            revenue: 0,
          };
        }
        productSales[sale.product_id].quantity += sale.quantity;
        productSales[sale.product_id].revenue += sale.total_amount;
      });

      const topProducts = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // Category breakdown
      const { data: productsData } = await supabase
        .from('products')
        .select('category_id, categories(name, color)');

      const categoryCounts: Record<string, { name: string; value: number; color: string }> = {};
      productsData?.forEach((product) => {
        const category = product.categories as unknown as { name: string; color: string } | null;
        if (!category || !product.category_id) return;
        if (!categoryCounts[product.category_id]) {
          categoryCounts[product.category_id] = {
            name: category.name,
            value: 0,
            color: category.color || '#6366f1',
          };
        }
        categoryCounts[product.category_id].value += 1;
      });

      const categoryBreakdown = Object.values(categoryCounts);

      // Warehouse performance
      const { data: inventoryData } = await supabase
        .from('inventory')
        .select('quantity, warehouse_id, warehouses(name), products(cost_price)');

      const warehouseStats: Record<string, { name: string; stock: number; value: number }> = {};
      inventoryData?.forEach((item) => {
        const warehouse = item.warehouses as unknown as { name: string } | null;
        const product = item.products as unknown as { cost_price: number } | null;
        if (!warehouse) return;
        if (!warehouseStats[item.warehouse_id]) {
          warehouseStats[item.warehouse_id] = { name: warehouse.name, stock: 0, value: 0 };
        }
        warehouseStats[item.warehouse_id].stock += item.quantity;
        warehouseStats[item.warehouse_id].value += item.quantity * (product?.cost_price || 0);
      });

      const warehousePerformance = Object.values(warehouseStats);

      // Supplier stats
      const { data: poData } = await supabase
        .from('purchase_orders')
        .select('supplier_id, total_amount, status, suppliers(name), supplier_ratings(on_time_deliveries, total_deliveries)')
        .gte('created_at', dateFilter);

      const supplierStats: Record<string, { name: string; orders: number; onTime: number; value: number }> = {};
      poData?.forEach((po) => {
        const supplier = po.suppliers as unknown as { name: string } | null;
        const rating = po.supplier_ratings as unknown as { on_time_deliveries: number; total_deliveries: number } | null;
        if (!supplier) return;
        if (!supplierStats[po.supplier_id]) {
          supplierStats[po.supplier_id] = { name: supplier.name, orders: 0, onTime: 0, value: 0 };
        }
        supplierStats[po.supplier_id].orders += 1;
        supplierStats[po.supplier_id].value += po.total_amount;
        if (po.status === 'received' && rating) {
          supplierStats[po.supplier_id].onTime = rating.total_deliveries > 0
            ? Math.round((rating.on_time_deliveries / rating.total_deliveries) * 100)
            : 0;
        }
      });

      const supplierStatsArray = Object.values(supplierStats).sort((a, b) => b.value - a.value).slice(0, 5);

      // Monthly trend
      const { data: monthlySales } = await supabase
        .from('sales')
        .select('total_amount, profit, sale_date')
        .gte('sale_date', dateFilter)
        .order('sale_date', { ascending: true });

      const monthlyData: Record<string, { revenue: number; cost: number }> = {};
      monthlySales?.forEach((sale) => {
        const month = new Date(sale.sale_date).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        if (!monthlyData[month]) {
          monthlyData[month] = { revenue: 0, cost: 0 };
        }
        monthlyData[month].revenue += sale.total_amount;
        monthlyData[month].cost += sale.total_amount - (sale.profit || 0);
      });

      const monthlyTrend = Object.entries(monthlyData).map(([month, data]) => ({
        month,
        revenue: data.revenue,
        cost: data.cost,
      }));

      // Stock alerts
      const { data: lowStockData } = await supabase
        .from('products')
        .select('id, name, reorder_level, cost_price, inventory(quantity)');

      let lowStockCount = 0;
      let lowStockValue = 0;
      let outOfStockCount = 0;
      let outOfStockValue = 0;

      lowStockData?.forEach((product) => {
        const inventory = product.inventory as unknown as { quantity: number }[] | null;
        const totalStock = inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0;
        if (totalStock === 0) {
          outOfStockCount++;
          outOfStockValue += product.cost_price * product.reorder_level;
        } else if (totalStock < product.reorder_level) {
          lowStockCount++;
          lowStockValue += product.cost_price * (product.reorder_level - totalStock);
        }
      });

      const stockAlerts = [
        { type: 'Low Stock', count: lowStockCount, value: lowStockValue },
        { type: 'Out of Stock', count: outOfStockCount, value: outOfStockValue },
      ];

      setReportData({
        topProducts,
        categoryBreakdown,
        warehousePerformance,
        supplierStats: supplierStatsArray,
        monthlyTrend,
        stockAlerts,
      });
    } catch (error) {
      console.error('Error fetching report data:', error);
      toast.addToast('error', 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    if (!reportData) return;

    const reportContent = [
      'SMART INVENTORY SUITE - COMPREHENSIVE REPORT',
      `Generated: ${new Date().toLocaleString()}`,
      `Period: Last ${dateRange === '30d' ? '30 days' : dateRange === '90d' ? '90 days' : 'year'}`,
      '',
      '=== TOP SELLING PRODUCTS ===',
      ...reportData.topProducts.map((p, i) => `${i + 1}. ${p.name} (${p.sku}) - ${p.quantity} units, $${p.revenue.toFixed(2)}`),
      '',
      '=== STOCK ALERTS ===',
      ...reportData.stockAlerts.map((a) => `${a.type}: ${a.count} items (Est. value: $${a.value.toFixed(2)})`),
      '',
      '=== WAREHOUSE PERFORMANCE ===',
      ...reportData.warehousePerformance.map((w) => `${w.name}: ${w.stock} units, $${w.value.toFixed(2)} value`),
    ].join('\n');

    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-report-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.addToast('success', 'Report downloaded');
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' as const, labels: { color: '#6b7280' } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9ca3af' } },
      y: { grid: { color: 'rgba(156, 163, 175, 0.1)' }, ticks: { color: '#9ca3af' } },
    },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
          <p className="text-gray-500 dark:text-gray-400">Comprehensive business insights</p>
        </div>
        <div className="flex gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            className="input-base"
          >
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
          <button onClick={exportReport} className="btn-primary">
            <Download className="w-5 h-5" />
            Export Report
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Revenue</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                ${reportData?.topProducts.reduce((sum, p) => sum + p.revenue, 0).toLocaleString() || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Items Sold</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reportData?.topProducts.reduce((sum, p) => sum + p.quantity, 0).toLocaleString() || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-warning flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Low Stock Items</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reportData?.stockAlerts.find((a) => a.type === 'Low Stock')?.count || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-secondary flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Active Suppliers</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reportData?.supplierStats.length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Monthly Revenue vs Cost</h3>
          <div className="h-64">
            <Line
              data={{
                labels: reportData?.monthlyTrend.map((m) => m.month) || [],
                datasets: [
                  {
                    label: 'Revenue',
                    data: reportData?.monthlyTrend.map((m) => m.revenue) || [],
                    borderColor: '#22c55e',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    fill: true,
                    tension: 0.4,
                  },
                  {
                    label: 'Cost',
                    data: reportData?.monthlyTrend.map((m) => m.cost) || [],
                    borderColor: '#f97316',
                    backgroundColor: 'rgba(249, 115, 22, 0.1)',
                    fill: true,
                    tension: 0.4,
                  },
                ],
              }}
              options={chartOptions}
            />
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Products by Category</h3>
          <div className="h-64 flex items-center justify-center">
            {reportData?.categoryBreakdown && reportData.categoryBreakdown.length > 0 && (
              <Doughnut
                data={{
                  labels: reportData.categoryBreakdown.map((c) => c.name),
                  datasets: [
                    {
                      data: reportData.categoryBreakdown.map((c) => c.value),
                      backgroundColor: reportData.categoryBreakdown.map((c) => c.color),
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom' } },
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Warehouse Stock Value</h3>
          <div className="h-64">
            <Bar
              data={{
                labels: reportData?.warehousePerformance.map((w) => w.name) || [],
                datasets: [
                  {
                    label: 'Stock Units',
                    data: reportData?.warehousePerformance.map((w) => w.stock) || [],
                    backgroundColor: 'rgba(59, 130, 246, 0.5)',
                  },
                ],
              }}
              options={chartOptions}
            />
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Supplier Performance</h3>
          <div className="h-64">
            <Bar
              data={{
                labels: reportData?.supplierStats.map((s) => s.name) || [],
                datasets: [
                  {
                    label: 'Order Value ($)',
                    data: reportData?.supplierStats.map((s) => s.value) || [],
                    backgroundColor: 'rgba(34, 197, 94, 0.5)',
                  },
                ],
              }}
              options={chartOptions}
            />
          </div>
        </div>
      </div>

      {/* Top Products Table */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Top 10 Selling Products</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Rank</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Product</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">SKU</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Qty Sold</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {reportData?.topProducts.map((product, index) => (
                <tr key={product.sku} className="table-row">
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                      index === 0 ? 'bg-warning-100 text-warning-700' :
                      index === 1 ? 'bg-gray-200 text-gray-700' :
                      index === 2 ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{product.name}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-sm">{product.sku}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{product.quantity}</td>
                  <td className="px-4 py-3 font-medium text-success-600">${product.revenue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Stock Alerts Summary</h3>
          <div className="space-y-4">
            {reportData?.stockAlerts.map((alert) => (
              <div key={alert.type} className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-secondary-800">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    alert.type === 'Out of Stock' ? 'bg-error-500' : 'bg-warning-500'
                  }`}>
                    <AlertTriangle className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{alert.type}</p>
                    <p className="text-sm text-gray-500">{alert.count} products</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900 dark:text-white">
                    ${alert.value.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500">Est. reorder value</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Supplier On-Time Rate</h3>
          <div className="space-y-3">
            {reportData?.supplierStats.map((supplier) => (
              <div key={supplier.name} className="flex items-center justify-between">
                <span className="text-gray-700 dark:text-gray-300">{supplier.name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 progress-bar">
                    <div
                      className={`progress-fill ${supplier.onTime > 90 ? 'bg-success-500' : supplier.onTime > 70 ? 'bg-warning-500' : 'bg-error-500'}`}
                      style={{ width: `${supplier.onTime}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-12 text-right">
                    {supplier.onTime}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
