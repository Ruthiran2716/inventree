import { useState, useEffect } from 'react';
import {
  Search,
  AlertTriangle,
  Clock,
  Package,
  Edit2,
  ArrowUpDown,
  Warehouse,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';
import { DataTable } from '../components/common/DataTable';
import { Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';

interface InventoryItem extends Tables<'inventory'> {
  products?: {
    id: string;
    name: string;
    sku: string;
    cost_price: number;
    selling_price: number;
    reorder_level: number;
    unit: string;
    has_expiry: boolean;
  };
  warehouses?: {
    id: string;
    name: string;
    code: string;
  };
}

export function Inventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<Tables<'warehouses'>[]>([]);
  const [products, setProducts] = useState<Tables<'products'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [expiryFilter, setExpiryFilter] = useState('');
  const toast = useToast();

  const [formData, setFormData] = useState({
    product_id: '',
    warehouse_id: '',
    quantity: '',
    batch_number: '',
    expiry_date: '',
  });

  useEffect(() => {
    fetchInventory();
    fetchWarehouses();
    fetchProducts();
  }, [search, warehouseFilter, expiryFilter]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('inventory')
        .select(`*, products(id, name, sku, cost_price, selling_price, reorder_level, unit, has_expiry), warehouses(id, name, code)`)
        .order('created_at', { ascending: false });

      if (warehouseFilter) {
        query = query.eq('warehouse_id', warehouseFilter);
      }

      if (expiryFilter === 'expiring_30') {
        const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        query = query.not('expiry_date', 'is', null).lte('expiry_date', futureDate);
      } else if (expiryFilter === 'expired') {
        query = query.not('expiry_date', 'is', null).lt('expiry_date', new Date().toISOString().split('T')[0]);
      }

      const { data, error } = await query;

      if (error) throw error;

      let filteredData = data || [];
      if (search) {
        const searchLower = search.toLowerCase();
        filteredData = filteredData.filter(
          (item) =>
            item.products?.name.toLowerCase().includes(searchLower) ||
            item.products?.sku.toLowerCase().includes(searchLower) ||
            item.batch_number?.toLowerCase().includes(searchLower)
        );
      }

      setInventory(filteredData);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      toast.addToast('error', 'Failed to fetch inventory');
    } finally {
      setLoading(false);
    }
  };

  const fetchWarehouses = async () => {
    const { data } = await supabase.from('warehouses').select('*').eq('is_active', true);
    setWarehouses(data || []);
  };

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('*').eq('is_active', true);
    setProducts(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        product_id: formData.product_id,
        warehouse_id: formData.warehouse_id,
        quantity: parseInt(formData.quantity) || 0,
        batch_number: formData.batch_number || null,
        expiry_date: formData.expiry_date || null,
        last_stocked_at: new Date().toISOString(),
      };

      if (editingItem) {
        const { error } = await supabase
          .from('inventory')
          .update(payload)
          .eq('id', editingItem.id);
        if (error) throw error;
        toast.addToast('success', 'Inventory updated successfully');
      } else {
        const { error } = await supabase.from('inventory').insert(payload);
        if (error) throw error;
        toast.addToast('success', 'Inventory added successfully');
      }

      setShowModal(false);
      resetForm();
      fetchInventory();
    } catch (error: unknown) {
      console.error('Error saving inventory:', error);
      const message = error instanceof Error ? error.message : 'Failed to save inventory';
      toast.addToast('error', 'Failed to save inventory', message);
    }
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setFormData({
      product_id: item.product_id,
      warehouse_id: item.warehouse_id,
      quantity: item.quantity.toString(),
      batch_number: item.batch_number || '',
      expiry_date: item.expiry_date ? item.expiry_date.split('T')[0] : '',
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      product_id: '',
      warehouse_id: '',
      quantity: '',
      batch_number: '',
      expiry_date: '',
    });
    setEditingItem(null);
  };

  const getStockStatus = (item: InventoryItem) => {
    const reorderLevel = item.products?.reorder_level || 10;
    if (item.quantity === 0) return { label: 'Out of Stock', color: 'error' };
    if (item.quantity < reorderLevel) return { label: 'Low Stock', color: 'warning' };
    return { label: 'In Stock', color: 'success' };
  };

  const getExpiryStatus = (item: InventoryItem) => {
    if (!item.expiry_date) return null;
    const daysUntilExpiry = Math.ceil(
      (new Date(item.expiry_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (daysUntilExpiry < 0) return { label: 'Expired', color: 'error', days: daysUntilExpiry };
    if (daysUntilExpiry <= 30) return { label: 'Expiring', color: 'warning', days: daysUntilExpiry };
    return { label: 'OK', color: 'success', days: daysUntilExpiry };
  };

  const columns = [
    {
      key: 'product',
      header: 'Product',
      render: (item: InventoryItem) => (
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{item.products?.name}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{item.products?.sku}</p>
        </div>
      ),
    },
    {
      key: 'warehouse',
      header: 'Warehouse',
      render: (item: InventoryItem) => (
        <div className="flex items-center gap-2">
          <Warehouse className="w-4 h-4 text-gray-400" />
          <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {item.warehouses?.name}
            </p>
            <p className="text-xs text-gray-500">{item.warehouses?.code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Quantity',
      sortable: true,
      render: (item: InventoryItem) => (
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-gray-400" />
          <span className="font-medium text-gray-900 dark:text-white">
            {item.quantity} {item.products?.unit}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Stock Status',
      render: (item: InventoryItem) => {
        const status = getStockStatus(item);
        const colors: Record<string, string> = {
          error: 'badge-error',
          warning: 'badge-warning',
          success: 'badge-success',
        };
        return (
          <span className={`badge ${colors[status.color]}`}>
            {status.label}
          </span>
        );
      },
    },
    {
      key: 'batch',
      header: 'Batch #',
      render: (item: InventoryItem) => (
        <span className="font-mono text-sm text-gray-600 dark:text-gray-400">
          {item.batch_number || '-'}
        </span>
      ),
    },
    {
      key: 'expiry',
      header: 'Expiry',
      render: (item: InventoryItem) => {
        const status = getExpiryStatus(item);
        if (!status) return <span className="text-gray-400">N/A</span>;
        const colors: Record<string, string> = {
          error: 'text-error-600 dark:text-error-400',
          warning: 'text-warning-600 dark:text-warning-400',
          success: 'text-success-600 dark:text-success-400',
        };
        return (
          <div className="flex items-center gap-1">
            {status.color !== 'success' && <Clock className="w-4 h-4" />}
            <span className={`text-sm ${colors[status.color]}`}>
              {status.days < 0
                ? `${Math.abs(status.days)}d ago`
                : status.days <= 30
                ? `${status.days}d left`
                : new Date(item.expiry_date!).toLocaleDateString()}
            </span>
          </div>
        );
      },
    },
    {
      key: 'value',
      header: 'Value',
      render: (item: InventoryItem) => (
        <span className="font-medium text-gray-900 dark:text-white">
          ${((item.quantity || 0) * (item.products?.cost_price || 0)).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: InventoryItem) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              openEditModal(item);
            }}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-secondary-700 transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const totalValue = inventory.reduce((sum, item) => {
    return sum + (item.quantity || 0) * (item.products?.cost_price || 0);
  }, 0);

  const lowStockCount = inventory.filter((item) => {
    const status = getStockStatus(item);
    return status.color !== 'success';
  }).length;

  const expiringCount = inventory.filter((item) => {
    const status = getExpiryStatus(item);
    return status && status.color !== 'success';
  }).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inventory</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage stock across warehouses</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary"
        >
          <ArrowUpDown className="w-5 h-5" />
          Add Stock
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Items</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{inventory.length}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Value</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                ${totalValue.toLocaleString()}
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
              <p className="text-sm text-gray-500 dark:text-gray-400">Low Stock</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{lowStockCount}</p>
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
              <p className="text-xl font-bold text-gray-900 dark:text-white">{expiringCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, SKU, or batch..."
              className="input-base pl-10"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="input-base"
            >
              <option value="">All Warehouses</option>
              {warehouses.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.name}
                </option>
              ))}
            </select>

            <select
              value={expiryFilter}
              onChange={(e) => setExpiryFilter(e.target.value)}
              className="input-base"
            >
              <option value="">All Items</option>
              <option value="expiring_30">Expiring in 30 days</option>
              <option value="expired">Already Expired</option>
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={inventory}
        columns={columns}
        loading={loading}
        pageSize={10}
      />

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingItem ? 'Edit Inventory' : 'Add Stock'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Product *
              </label>
              <select
                required
                value={formData.product_id}
                onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                className="input-base"
                disabled={!!editingItem}
              >
                <option value="">Select Product</option>
                {products.map((prod) => (
                  <option key={prod.id} value={prod.id}>
                    {prod.name} ({prod.sku})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Warehouse *
              </label>
              <select
                required
                value={formData.warehouse_id}
                onChange={(e) => setFormData({ ...formData, warehouse_id: e.target.value })}
                className="input-base"
                disabled={!!editingItem}
              >
                <option value="">Select Warehouse</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                min="0"
                required
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="input-base"
                placeholder="Enter quantity"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Batch Number
              </label>
              <input
                type="text"
                value={formData.batch_number}
                onChange={(e) => setFormData({ ...formData, batch_number: e.target.value })}
                className="input-base"
                placeholder="e.g., BATCH-001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={formData.expiry_date}
                onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                className="input-base"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-secondary-700">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingItem ? 'Update Stock' : 'Add Stock'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
