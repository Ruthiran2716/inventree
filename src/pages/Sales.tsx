import { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Package,
  Search,
  Download,
  BarChart3,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';
import { DataTable } from '../components/common/DataTable';
import { useToast } from '../components/ui/Toast';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface SaleWithDetails extends Tables<'sales'> {
  products?: { name: string; sku: string };
  warehouses?: { name: string };
}

export function Sales() {
  const [sales, setSales] = useState<SaleWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalProfit: 0,
    totalItems: 0,
    avgOrderValue: 0,
    growthRate: 0,
  });
  const [chartData, setChartData] = useState<{ labels: string[]; revenue: number[]; profit: number[] } | null>(null);
  const toast = useToast();

  useEffect(() => {
    fetchSales();
  }, [dateRange]);

  const getDateFilter = () => {
    const now = new Date();
    switch (dateRange) {
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      case '90d':
        return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
      default:
        return null;
    }
  };

  const fetchSales = async () => {
    try {
      setLoading(true);
      const dateFilter = getDateFilter();

      let query = supabase
        .from('sales')
        .select(`*, products(name, sku), warehouses(name)`)
        .order('sale_date', { ascending: false });

      if (dateFilter) {
        query = query.gte('sale_date', dateFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setSales(data || []);

      // Calculate stats
      const totalRevenue = data?.reduce((sum, sale) => sum + sale.total_amount, 0) || 0;
      const totalProfit = data?.reduce((sum, sale) => sum + (sale.profit || 0), 0) || 0;
      const totalItems = data?.reduce((sum, sale) => sum + sale.quantity, 0) || 0;
      const avgOrderValue = data?.length ? totalRevenue / data.length : 0;

      // Fetch previous period for growth calculation
      if (dateFilter) {
        const prevDateFilter = new Date(new Date(dateFilter).getTime() - (new Date().getTime() - new Date(dateFilter).getTime())).toISOString();
        const { data: prevData } = await supabase
          .from('sales')
          .select('total_amount')
          .gte('sale_date', prevDateFilter)
          .lt('sale_date', dateFilter);

        const prevRevenue = prevData?.reduce((sum, sale) => sum + sale.total_amount, 0) || 0;
        const growthRate = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0;
        setStats({ totalRevenue, totalProfit, totalItems, avgOrderValue, growthRate });
      } else {
        setStats({ totalRevenue, totalProfit, totalItems, avgOrderValue, growthRate: 0 });
      }

      // Prepare chart data
      const salesByDate: Record<string, { revenue: number; profit: number }> = {};
      data?.forEach((sale) => {
        const date = new Date(sale.sale_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (!salesByDate[date]) {
          salesByDate[date] = { revenue: 0, profit: 0 };
        }
        salesByDate[date].revenue += sale.total_amount;
        salesByDate[date].profit += sale.profit || 0;
      });

      const sortedDates = Object.keys(salesByDate).slice(-14);
      setChartData({
        labels: sortedDates,
        revenue: sortedDates.map((d) => salesByDate[d].revenue),
        profit: sortedDates.map((d) => salesByDate[d].profit),
      });
    } catch (error) {
      console.error('Error fetching sales:', error);
      toast.addToast('error', 'Failed to fetch sales data');
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const csvRows = [
      ['Transaction ID', 'Date', 'Product', 'SKU', 'Warehouse', 'Quantity', 'Unit Price', 'Total', 'Profit'],
      ...sales.map((sale) => [
        sale.transaction_id,
        new Date(sale.sale_date).toLocaleDateString(),
        sale.products?.name || '',
        sale.products?.sku || '',
        sale.warehouses?.name || '',
        sale.quantity,
        sale.unit_price,
        sale.total_amount,
        sale.profit || 0,
      ]),
    ];

    const csvContent = csvRows.map((row) => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.addToast('success', 'Sales report downloaded');
  };

  const filteredSales = sales.filter((sale) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      sale.transaction_id.toLowerCase().includes(searchLower) ||
      sale.products?.name.toLowerCase().includes(searchLower) ||
      sale.products?.sku.toLowerCase().includes(searchLower)
    );
  });

  const columns = [
    {
      key: 'transaction_id',
      header: 'Transaction',
      render: (item: SaleWithDetails) => (
        <span className="font-mono text-sm text-gray-600 dark:text-gray-400">
          {item.transaction_id}
        </span>
      ),
    },
    {
      key: 'sale_date',
      header: 'Date',
      sortable: true,
      render: (item: SaleWithDetails) => (
        <span className="text-gray-700 dark:text-gray-300">
          {new Date(item.sale_date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      render: (item: SaleWithDetails) => (
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{item.products?.name}</p>
          <p className="text-xs text-gray-500">{item.products?.sku}</p>
        </div>
      ),
    },
    {
      key: 'warehouse',
      header: 'Location',
      render: (item: SaleWithDetails) => (
        <span className="text-gray-600 dark:text-gray-400">{item.warehouses?.name}</span>
      ),
    },
    {
      key: 'quantity',
      header: 'Qty',
      sortable: true,
      render: (item: SaleWithDetails) => (
        <span className="text-gray-700 dark:text-gray-300">{item.quantity}</span>
      ),
    },
    {
      key: 'unit_price',
      header: 'Unit Price',
      render: (item: SaleWithDetails) => (
        <span className="text-gray-600 dark:text-gray-400">${item.unit_price.toFixed(2)}</span>
      ),
    },
    {
      key: 'total_amount',
      header: 'Total',
      sortable: true,
      render: (item: SaleWithDetails) => (
        <span className="font-medium text-gray-900 dark:text-white">
          ${item.total_amount.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'profit',
      header: 'Profit',
      sortable: true,
      render: (item: SaleWithDetails) => (
        <span
          className={`font-medium ${
            (item.profit || 0) > 0
              ? 'text-success-600 dark:text-success-400'
              : 'text-error-600 dark:text-error-400'
          }`}
        >
          ${(item.profit || 0).toFixed(2)}
        </span>
      ),
    },
  ];

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' as const },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9ca3af' } },
      y: { grid: { color: 'rgba(156, 163, 175, 0.1)' }, ticks: { color: '#9ca3af' } },
    },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Sales</h1>
          <p className="text-gray-500 dark:text-gray-400">Track sales and revenue performance</p>
        </div>
        <div className="flex gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            className="input-base"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
          <button onClick={exportToCSV} className="btn-secondary">
            <Download className="w-5 h-5" />
            Export
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Revenue</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                ${stats.totalRevenue.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Profit</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                ${stats.totalProfit.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-accent flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Items Sold</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.totalItems}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-warning flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Avg Order</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                ${stats.avgOrderValue.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stats.growthRate >= 0 ? 'gradient-success' : 'gradient-error'}`}>
              {stats.growthRate >= 0 ? (
                <TrendingUp className="w-5 h-5 text-white" />
              ) : (
                <TrendingDown className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Growth</p>
              <p className={`text-xl font-bold ${stats.growthRate >= 0 ? 'text-success-600' : 'text-error-600'}`}>
                {stats.growthRate >= 0 ? '+' : ''}{stats.growthRate.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue Trend</h3>
          {chartData && (
            <div className="h-64">
              <Line
                data={{
                  labels: chartData.labels,
                  datasets: [
                    {
                      label: 'Revenue',
                      data: chartData.revenue,
                      borderColor: '#22c55e',
                      backgroundColor: 'rgba(34, 197, 94, 0.1)',
                      fill: true,
                      tension: 0.4,
                    },
                  ],
                }}
                options={chartOptions}
              />
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profit vs Revenue</h3>
          {chartData && (
            <div className="h-64">
              <Bar
                data={{
                  labels: chartData.labels.slice(-7),
                  datasets: [
                    {
                      label: 'Revenue',
                      data: chartData.revenue.slice(-7),
                      backgroundColor: 'rgba(59, 130, 246, 0.5)',
                    },
                    {
                      label: 'Profit',
                      data: chartData.profit.slice(-7),
                      backgroundColor: 'rgba(34, 197, 94, 0.5)',
                    },
                  ],
                }}
                options={chartOptions}
              />
            </div>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by transaction ID, product name, or SKU..."
            className="input-base pl-10"
          />
        </div>
      </div>

      {/* Sales Table */}
      <DataTable
        data={filteredSales}
        columns={columns}
        loading={loading}
        pageSize={15}
      />
    </div>
  );
}
