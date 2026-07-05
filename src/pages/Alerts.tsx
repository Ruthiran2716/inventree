import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Clock,
  Package,
  DollarSign,
  TrendingDown,
  CheckCircle,
  RefreshCw,
  Bell,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';

interface Alert {
  id: string;
  type: 'low_stock' | 'out_of_stock' | 'expiring_soon' | 'expired' | 'budget_warning' | 'po_delayed';
  title: string;
  message: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  reference: string;
  created_at: string;
  resolved: boolean;
}

const severityStyles: Record<string, { badge: string; bg: string; icon: string }> = {
  critical: {
    badge: 'badge-error',
    bg: 'border-l-4 border-error-500 bg-error-50 dark:bg-error-900/20',
    icon: 'text-error-500',
  },
  high: {
    badge: 'badge-warning',
    bg: 'border-l-4 border-warning-500 bg-warning-50 dark:bg-warning-900/20',
    icon: 'text-warning-500',
  },
  medium: {
    badge: 'badge-primary',
    bg: 'border-l-4 border-primary-500 bg-primary-50 dark:bg-primary-900/20',
    icon: 'text-primary-500',
  },
  low: {
    badge: 'badge-secondary',
    bg: 'border-l-4 border-gray-400 bg-gray-50 dark:bg-secondary-800',
    icon: 'text-gray-500',
  },
};

const alertTypeIcons: Record<string, React.ElementType> = {
  low_stock: Package,
  out_of_stock: Package,
  expiring_soon: Clock,
  expired: Clock,
  budget_warning: DollarSign,
  po_delayed: TrendingDown,
};

export function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');
  const [resolved, setResolved] = useState<Record<string, boolean>>({});
  const toast = useToast();

  useEffect(() => {
    generateAlerts();
  }, []);

  const generateAlerts = async () => {
    try {
      setLoading(true);
      const generatedAlerts: Alert[] = [];

      // Low/Out-of-stock alerts
      const { data: products } = await supabase
        .from('products')
        .select('id, name, sku, reorder_level, inventory(quantity)');

      products?.forEach((product) => {
        const inventory = product.inventory as unknown as { quantity: number }[] | null;
        const totalStock = inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0;
        if (totalStock === 0) {
          generatedAlerts.push({
            id: `stock-${product.id}`,
            type: 'out_of_stock',
            title: 'Out of Stock',
            message: `${product.name} (${product.sku}) has no remaining stock.`,
            severity: 'critical',
            reference: product.sku,
            created_at: new Date().toISOString(),
            resolved: false,
          });
        } else if (totalStock < product.reorder_level) {
          generatedAlerts.push({
            id: `low-${product.id}`,
            type: 'low_stock',
            title: 'Low Stock Warning',
            message: `${product.name} (${product.sku}) has only ${totalStock} units remaining (reorder at ${product.reorder_level}).`,
            severity: totalStock < product.reorder_level / 2 ? 'high' : 'medium',
            reference: product.sku,
            created_at: new Date().toISOString(),
            resolved: false,
          });
        }
      });

      // Expiry alerts
      const today = new Date().toISOString().split('T')[0];
      const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const { data: expiredItems } = await supabase
        .from('inventory')
        .select('id, expiry_date, quantity, batch_number, products(name, sku)')
        .not('expiry_date', 'is', null)
        .lt('expiry_date', today);

      expiredItems?.forEach((item) => {
        const product = item.products as unknown as { name: string; sku: string } | null;
        generatedAlerts.push({
          id: `expired-${item.id}`,
          type: 'expired',
          title: 'Expired Stock',
          message: `${product?.name} (Batch: ${item.batch_number || 'N/A'}) has ${item.quantity} units past expiry date.`,
          severity: 'critical',
          reference: product?.sku || '',
          created_at: new Date().toISOString(),
          resolved: false,
        });
      });

      const { data: expiringItems } = await supabase
        .from('inventory')
        .select('id, expiry_date, quantity, batch_number, products(name, sku)')
        .not('expiry_date', 'is', null)
        .gte('expiry_date', today)
        .lte('expiry_date', in30Days);

      expiringItems?.forEach((item) => {
        const product = item.products as unknown as { name: string; sku: string } | null;
        const daysLeft = Math.ceil((new Date(item.expiry_date!).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        generatedAlerts.push({
          id: `expiring-${item.id}`,
          type: 'expiring_soon',
          title: 'Expiring Soon',
          message: `${product?.name} (Batch: ${item.batch_number || 'N/A'}) expires in ${daysLeft} days. ${item.quantity} units affected.`,
          severity: daysLeft <= 7 ? 'high' : 'medium',
          reference: product?.sku || '',
          created_at: new Date().toISOString(),
          resolved: false,
        });
      });

      // Budget alerts
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const { data: budget } = await supabase
        .from('budget_settings')
        .select('*')
        .eq('month', currentMonth)
        .eq('year', currentYear)
        .maybeSingle();

      if (budget) {
        const pct = (budget.spent / budget.total_budget) * 100;
        if (pct >= 90) {
          generatedAlerts.push({
            id: 'budget-critical',
            type: 'budget_warning',
            title: 'Budget Critical',
            message: `Monthly procurement budget is ${pct.toFixed(0)}% exhausted ($${budget.spent.toLocaleString()} of $${budget.total_budget.toLocaleString()}).`,
            severity: 'critical',
            reference: `${currentMonth}/${currentYear}`,
            created_at: new Date().toISOString(),
            resolved: false,
          });
        } else if (pct >= 70) {
          generatedAlerts.push({
            id: 'budget-warning',
            type: 'budget_warning',
            title: 'Budget Warning',
            message: `Monthly procurement budget is ${pct.toFixed(0)}% used. $${(budget.total_budget - budget.spent).toLocaleString()} remaining.`,
            severity: 'medium',
            reference: `${currentMonth}/${currentYear}`,
            created_at: new Date().toISOString(),
            resolved: false,
          });
        }
      }

      // Delayed PO alerts
      const { data: delayedOrders } = await supabase
        .from('purchase_orders')
        .select('id, po_number, expected_delivery, suppliers(name)')
        .in('status', ['ordered', 'approved'])
        .lt('expected_delivery', today)
        .not('expected_delivery', 'is', null);

      delayedOrders?.forEach((po) => {
        const supplier = po.suppliers as unknown as { name: string } | null;
        const daysLate = Math.ceil((Date.now() - new Date(po.expected_delivery!).getTime()) / (1000 * 60 * 60 * 24));
        generatedAlerts.push({
          id: `po-delayed-${po.id}`,
          type: 'po_delayed',
          title: 'Purchase Order Delayed',
          message: `${po.po_number} from ${supplier?.name} is ${daysLate} day${daysLate > 1 ? 's' : ''} overdue.`,
          severity: daysLate > 7 ? 'high' : 'medium',
          reference: po.po_number,
          created_at: new Date().toISOString(),
          resolved: false,
        });
      });

      // Sort by severity
      const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      generatedAlerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

      setAlerts(generatedAlerts);
    } catch (error) {
      console.error('Error generating alerts:', error);
      toast.addToast('error', 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const resolveAlert = (id: string) => {
    setResolved((prev) => ({ ...prev, [id]: true }));
    toast.addToast('success', 'Alert marked as resolved');
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (resolved[alert.id]) return false;
    if (filter === 'all') return true;
    return alert.severity === filter;
  });

  const criticalCount = alerts.filter((a) => a.severity === 'critical' && !resolved[a.id]).length;
  const highCount = alerts.filter((a) => a.severity === 'high' && !resolved[a.id]).length;
  const mediumCount = alerts.filter((a) => a.severity === 'medium' && !resolved[a.id]).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Alerts</h1>
          <p className="text-gray-500 dark:text-gray-400">
            {filteredAlerts.length} active alert{filteredAlerts.length !== 1 ? 's' : ''} requiring attention
          </p>
        </div>
        <button
          onClick={generateAlerts}
          disabled={loading}
          className="btn-secondary"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Alert Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setFilter(filter === 'critical' ? 'all' : 'critical')}
          className={`glass-card p-4 cursor-pointer transition-all hover:shadow-lg ${filter === 'critical' ? 'ring-2 ring-error-500' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-error-500 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Critical</p>
              <p className="text-2xl font-bold text-error-600">{criticalCount}</p>
            </div>
          </div>
        </div>

        <div
          onClick={() => setFilter(filter === 'high' ? 'all' : 'high')}
          className={`glass-card p-4 cursor-pointer transition-all hover:shadow-lg ${filter === 'high' ? 'ring-2 ring-warning-500' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-warning-500 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500">High</p>
              <p className="text-2xl font-bold text-warning-600">{highCount}</p>
            </div>
          </div>
        </div>

        <div
          onClick={() => setFilter(filter === 'medium' ? 'all' : 'medium')}
          className={`glass-card p-4 cursor-pointer transition-all hover:shadow-lg ${filter === 'medium' ? 'ring-2 ring-primary-500' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-500 flex items-center justify-center">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Medium</p>
              <p className="text-2xl font-bold text-primary-600">{mediumCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass-card p-4">
              <div className="skeleton w-full h-16" />
            </div>
          ))
        ) : filteredAlerts.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <CheckCircle className="w-16 h-16 text-success-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">All Clear!</h3>
            <p className="text-gray-500 dark:text-gray-400">No active alerts at this time</p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const style = severityStyles[alert.severity];
            const Icon = alertTypeIcons[alert.type] || AlertTriangle;

            return (
              <div key={alert.id} className={`glass-card p-4 ${style.bg}`}>
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-lg bg-white dark:bg-secondary-800 flex items-center justify-center flex-shrink-0 shadow-sm`}>
                    <Icon className={`w-5 h-5 ${style.icon}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white">{alert.title}</h3>
                      <span className={`badge ${style.badge}`}>{alert.severity}</span>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{alert.message}</p>
                    <p className="text-xs text-gray-500 mt-1">Ref: {alert.reference}</p>
                  </div>

                  <button
                    onClick={() => resolveAlert(alert.id)}
                    className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm
                             bg-white dark:bg-secondary-800 text-success-600 dark:text-success-400
                             hover:bg-success-50 dark:hover:bg-success-900/20 transition-colors border
                             border-success-200 dark:border-success-800"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Resolve
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
