import { useState, useEffect } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Clock,
  Package,
  Truck,
  BarChart3,
  Brain,
  ArrowUpRight,
  ArrowDownRight,
  Lightbulb,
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
import { Line } from 'react-chartjs-2';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';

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

interface DemandForecast {
  product_id: string;
  product_name: string;
  sku: string;
  current_stock: number;
  predicted_demand: number;
  confidence: number;
  trend: 'up' | 'down' | 'stable';
  days_until_stockout: number;
}

interface ReorderRecommendation {
  product_id: string;
  product_name: string;
  sku: string;
  supplier_name: string;
  suggested_quantity: number;
  estimated_cost: number;
  priority: 'high' | 'medium' | 'low';
  reason: string;
}

interface SupplierRecommendation {
  supplier_id: string;
  supplier_name: string;
  rating: number;
  price_score: number;
  delivery_score: number;
  recommended: boolean;
  reason: string;
}

interface ExpiryAlertItem extends Tables<'inventory'> {
  products?: { name: string; sku: string };
}

export function AIInsights() {
  const [loading, setLoading] = useState(true);
  const [demandForecasts, setDemandForecasts] = useState<DemandForecast[]>([]);
  const [reorderRecommendations, setReorderRecommendations] = useState<ReorderRecommendation[]>([]);
  const [supplierRecommendations, setSupplierRecommendations] = useState<SupplierRecommendation[]>([]);
  const [expiryAlerts, setExpiryAlerts] = useState<ExpiryAlertItem[]>([]);
  const [deadStock, setDeadStock] = useState<{ product_name: string; sku: string; stock: number; value: number }[]>([]);
  const [analyticsData, setAnalyticsData] = useState<{ labels: string[]; sales: number[]; predictions: number[] } | null>(null);

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      setLoading(true);

      // Fetch sales data for forecasting
      const { data: salesData } = await supabase
        .from('sales')
        .select('product_id, quantity, sale_date')
        .gte('sale_date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('sale_date', { ascending: true });

      // Fetch products with inventory
      const { data: inventoryData } = await supabase
        .from('inventory')
        .select(`quantity, products(id, name, sku, cost_price, selling_price, reorder_level, suppliers(name))`);

      // Process demand forecasts
      const productSales: Record<string, { total: number; count: number; lastSold?: Date }> = {};
      salesData?.forEach((sale) => {
        if (!productSales[sale.product_id]) {
          productSales[sale.product_id] = { total: 0, count: 0 };
        }
        productSales[sale.product_id].total += sale.quantity;
        productSales[sale.product_id].count += 1;
        productSales[sale.product_id].lastSold = new Date(sale.sale_date);
      });

      const forecasts: DemandForecast[] = [];
      const recommendations: ReorderRecommendation[] = [];

      const processedProducts = new Set<string>();
      inventoryData?.forEach((item) => {
        const productData = Array.isArray(item.products) ? item.products[0] : item.products;
        const productId = productData?.id;
        if (!productId || processedProducts.has(productId)) return;
        processedProducts.add(productId);

        const product = productData as unknown as { id: string; name: string; sku: string; cost_price: number; reorder_level: number; suppliers?: { name: string } };
        const sales = productSales[productId] || { total: 0, count: 0 };
        const dailyAverage = sales.total / 30;
        const currentStock = item.quantity;
        const predictedDemand = Math.round(dailyAverage * 7);
        const daysUntilStockout = dailyAverage > 0 ? Math.round(currentStock / dailyAverage) : 999;

        forecasts.push({
          product_id: productId,
          product_name: product?.name || 'Unknown',
          sku: product?.sku || '',
          current_stock: currentStock,
          predicted_demand: predictedDemand,
          confidence: sales.count > 7 ? 85 : sales.count > 3 ? 60 : 40,
          trend: dailyAverage > (sales.total / 60) ? 'up' : dailyAverage < (sales.total / 60) ? 'down' : 'stable',
          days_until_stockout: daysUntilStockout,
        });

        // Reorder recommendations
        if (currentStock < (product?.reorder_level || 10)) {
          const suggestedQty = Math.max(0, (product?.reorder_level || 10) * 3 - currentStock);
          recommendations.push({
            product_id: productId,
            product_name: product?.name || 'Unknown',
            sku: product?.sku || '',
            supplier_name: product?.suppliers?.name || 'Unknown',
            suggested_quantity: suggestedQty,
            estimated_cost: suggestedQty * (product?.cost_price || 0),
            priority: currentStock < (product?.reorder_level || 10) / 2 ? 'high' : 'medium',
            reason: `Stock (${currentStock}) is below reorder level (${product?.reorder_level})`,
          });
        }
      });

      setDemandForecasts(forecasts.slice(0, 10));
      setReorderRecommendations(recommendations);

      // Fetch expiry alerts
      const { data: expiringItems } = await supabase
        .from('inventory')
        .select(`*, products(name, sku)`)
        .not('expiry_date', 'is', null)
        .gt('expiry_date', new Date().toISOString().split('T')[0])
        .lt('expiry_date', new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
        .order('expiry_date', { ascending: true });

      setExpiryAlerts(expiringItems || []);

      // Check for dead stock (no sales in last 30 days with stock > 0)
      const deadStockItems: { product_name: string; sku: string; stock: number; value: number }[] = [];
      inventoryData?.forEach((item) => {
        if (item.quantity > 0) {
          const productData = Array.isArray(item.products) ? item.products[0] : item.products;
          const productId = productData?.id;
          const product = productData as unknown as { name: string; sku: string; cost_price: number };
          if (!productSales[productId] || productSales[productId].total === 0) {
            deadStockItems.push({
              product_name: product?.name || 'Unknown',
              sku: product?.sku || '',
              stock: item.quantity,
              value: item.quantity * (product?.cost_price || 0),
            });
          }
        }
      });
      setDeadStock(deadStockItems.slice(0, 5));

      // Supplier recommendations
      const { data: suppliersData } = await supabase
        .from('suppliers')
        .select(`*, supplier_ratings(*)`)
        .eq('is_active', true);

      const supplierRecs: SupplierRecommendation[] = (suppliersData || []).map((sup) => {
        const ratings = sup.supplier_ratings as unknown as Tables<'supplier_ratings'>[] | undefined;
        const rating = ratings?.[0];
        const deliveryScore = rating?.average_delivery_days ? Math.max(0, 10 - rating.average_delivery_days) : 5;
        const qualityScore = (rating?.quality_rating || 0) * 2;
        const totalDeliveries = rating?.total_deliveries || 0;
        const onTimeDeliveries = rating?.on_time_deliveries || 0;
        const onTimeRate = totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 0;

        return {
          supplier_id: sup.id,
          supplier_name: sup.name,
          rating: rating ? ((rating.delivery_rating + rating.quality_rating + rating.communication_rating) / 3) : 0,
          price_score: deliveryScore,
          delivery_score: onTimeRate,
          recommended: onTimeRate > 90 && qualityScore > 8,
          reason: onTimeRate > 90 ? 'Excellent on-time delivery' : qualityScore > 8 ? 'High quality rating' : 'Reliable supplier',
        };
      }).sort((a, b) => b.rating - a.rating);

      setSupplierRecommendations(supplierRecs.slice(0, 5));

      // Analytics data for chart
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000);
        return date.toLocaleDateString('en-US', { weekday: 'short' });
      });

      const salesByDay = Array(7).fill(0);
      salesData?.forEach((sale) => {
        const saleDate = new Date(sale.sale_date);
        const dayIndex = Math.floor((Date.now() - saleDate.getTime()) / (24 * 60 * 60 * 1000));
        if (dayIndex >= 0 && dayIndex < 7) {
          salesByDay[6 - dayIndex] += sale.quantity;
        }
      });

      // Simple prediction: average of last 7 days +- trend
      const avgSales = salesByDay.reduce((a, b) => a + b, 0) / 7;
      const predictions = last7Days.map((_, i) => Math.round(avgSales * (1 + (i * 0.05))));

      setAnalyticsData({
        labels: last7Days,
        sales: salesByDay,
        predictions: last7Days.map(() => predictions[3]), // Flat prediction line
      });
    } catch (error) {
      console.error('Error fetching insights:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { color: '#6b7280' },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9ca3af' } },
      y: { grid: { color: 'rgba(156, 163, 175, 0.1)' }, ticks: { color: '#9ca3af' } },
    },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI Insights</h1>
            <p className="text-gray-500 dark:text-gray-400">Smart recommendations for your inventory</p>
          </div>
        </div>
      </div>

      {/* AI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-warning flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Reorder Needed</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reorderRecommendations.filter((r) => r.priority === 'high').length}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-error flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Expiring Soon</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{expiryAlerts.length}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-secondary flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Dead Stock</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{deadStock.length}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Top Suppliers</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {supplierRecommendations.filter((s) => s.recommended).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Demand Forecast Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Demand Forecast</h3>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Predicted demand for next 7 days based on historical sales
          </p>

          <div className="space-y-3 max-h-80 overflow-y-auto">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton w-full h-16 rounded-lg" />
              ))
            ) : demandForecasts.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No forecast data available</p>
            ) : (
              demandForecasts.map((forecast) => (
                <div key={forecast.product_id} className="glass-card p-3 flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 dark:text-white">{forecast.product_name}</p>
                    <p className="text-xs text-gray-500">{forecast.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {forecast.predicted_demand} units
                    </p>
                    <div className="flex items-center justify-end gap-1 text-xs">
                      {forecast.trend === 'up' ? (
                        <ArrowUpRight className="w-3 h-3 text-success-500" />
                      ) : forecast.trend === 'down' ? (
                        <ArrowDownRight className="w-3 h-3 text-error-500" />
                      ) : null}
                      <span className="text-gray-500">{forecast.confidence}% confidence</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sales Trend with Prediction */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-primary-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Sales Trend & Prediction</h3>
          </div>
          {analyticsData && (
            <div className="h-64">
              <Line
                data={{
                  labels: analyticsData.labels,
                  datasets: [
                    {
                      label: 'Actual Sales',
                      data: analyticsData.sales,
                      borderColor: '#3b82f6',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      fill: true,
                      tension: 0.4,
                    },
                    {
                      label: 'Predicted',
                      data: analyticsData.predictions,
                      borderColor: '#22c55e',
                      borderDash: [5, 5],
                      fill: false,
                      tension: 0.4,
                    },
                  ],
                }}
                options={chartOptions}
              />
            </div>
          )}
        </div>
      </div>

      {/* Reorder Recommendations */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="w-5 h-5 text-warning-500" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Smart Reorder Suggestions</h3>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          AI-generated purchase recommendations based on stock levels and sales velocity
        </p>

        <div className="space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton w-full h-20 rounded-lg" />
            ))
          ) : reorderRecommendations.length === 0 ? (
            <div className="text-center py-8">
              <Sparkles className="w-12 h-12 text-success-500 mx-auto mb-2" />
              <p className="text-gray-500 dark:text-gray-400">All products are well stocked!</p>
            </div>
          ) : (
            reorderRecommendations.map((rec) => (
              <div key={rec.product_id} className="glass-card p-4 flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        rec.priority === 'high'
                          ? 'bg-error-500'
                          : rec.priority === 'medium'
                          ? 'bg-warning-500'
                          : 'bg-success-500'
                      }`}
                    />
                    <p className="font-medium text-gray-900 dark:text-white">{rec.product_name}</p>
                    <span className="badge-secondary">{rec.sku}</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{rec.reason}</p>
                  <p className="text-xs text-gray-400 mt-1">Supplier: {rec.supplier_name}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900 dark:text-white">
                    Order: {rec.suggested_quantity} units
                  </p>
                  <p className="text-sm text-gray-500">Est. ${rec.estimated_cost.toLocaleString()}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Expiry Alerts & Dead Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-error-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Expiry Alerts</h3>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Products expiring within 30 days
          </p>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {expiryAlerts.length === 0 ? (
              <p className="text-center text-gray-500 py-4">No products expiring soon</p>
            ) : (
              expiryAlerts.map((item) => {
                const product = item.products as unknown as { name: string; sku: string };
                const daysLeft = Math.ceil(
                  (new Date(item.expiry_date!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                );
                return (
                  <div key={item.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-secondary-800">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {product?.name}
                      </p>
                      <p className="text-xs text-gray-500">{item.batch_number}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${daysLeft <= 7 ? 'text-error-500' : 'text-warning-500'}`}>
                        {daysLeft} days
                      </p>
                      <p className="text-xs text-gray-500">{item.quantity} units</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-warning-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Dead Stock Detection</h3>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Products with stock but no sales in the last 30 days
          </p>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {deadStock.length === 0 ? (
              <p className="text-center text-gray-500 py-4">No dead stock detected</p>
            ) : (
              deadStock.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-secondary-800">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{item.product_name}</p>
                    <p className="text-xs text-gray-500">{item.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900 dark:text-white">${item.value.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{item.stock} units</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Supplier Recommendations */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Truck className="w-5 h-5 text-accent-500" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Supplier Recommendations</h3>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Best suppliers based on delivery performance, quality, and pricing
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {supplierRecommendations.map((sup) => (
            <div
              key={sup.supplier_id}
              className={`p-4 rounded-xl ${
                sup.recommended
                  ? 'bg-success-50 dark:bg-success-900/20 border-2 border-success-500'
                  : 'bg-gray-50 dark:bg-secondary-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-gray-900 dark:text-white text-sm">{sup.supplier_name}</p>
                {sup.recommended && <Sparkles className="w-4 h-4 text-warning-500" />}
              </div>
              <div className="flex items-center gap-1 mb-2">
                <span className="text-warning-500">
                  {Array.from({ length: Math.round(sup.rating) }, () => '\u2605').join('')}
                </span>
                <span className="text-xs text-gray-500">{sup.rating.toFixed(1)}</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{sup.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
