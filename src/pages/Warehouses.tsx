import { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  MapPin,
  Warehouse as WarehouseIcon,
  Package,
  BarChart,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';
import { DataTable } from '../components/common/DataTable';
import { Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';

interface WarehouseWithStats extends Tables<'warehouses'> {
  inventory?: { quantity: number }[];
  product_count?: number;
}

export function Warehouses() {
  const [warehouses, setWarehouses] = useState<WarehouseWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseWithStats | null>(null);
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    city: '',
    capacity: '1000',
    is_active: true,
  });

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const fetchWarehouses = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('warehouses')
        .select(`*, inventory(quantity)`)
        .order('name', { ascending: true });

      if (error) throw error;

      const warehouseStats = await Promise.all(
        (data || []).map(async (wh) => {
          const { count } = await supabase
            .from('inventory')
            .select('*', { count: 'exact', head: true })
            .eq('warehouse_id', wh.id)
            .gt('quantity', 0);
          return { ...wh, product_count: count || 0 };
        })
      );

      setWarehouses(warehouseStats);
    } catch (error) {
      console.error('Error fetching warehouses:', error);
      toast.addToast('error', 'Failed to fetch warehouses');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        name: formData.name,
        code: formData.code || null,
        address: formData.address || null,
        city: formData.city || null,
        capacity: parseInt(formData.capacity) || 1000,
        is_active: formData.is_active,
      };

      if (editingWarehouse) {
        const { error } = await supabase
          .from('warehouses')
          .update(payload)
          .eq('id', editingWarehouse.id);
        if (error) throw error;
        toast.addToast('success', 'Warehouse updated successfully');
      } else {
        const { error } = await supabase.from('warehouses').insert(payload);
        if (error) throw error;
        toast.addToast('success', 'Warehouse created successfully');
      }

      setShowModal(false);
      resetForm();
      fetchWarehouses();
    } catch (error: unknown) {
      console.error('Error saving warehouse:', error);
      const message = error instanceof Error ? error.message : 'Failed to save warehouse';
      toast.addToast('error', 'Failed to save warehouse', message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this warehouse?')) return;

    try {
      const { error } = await supabase.from('warehouses').delete().eq('id', id);
      if (error) throw error;
      toast.addToast('success', 'Warehouse deleted successfully');
      fetchWarehouses();
    } catch (error: unknown) {
      console.error('Error deleting warehouse:', error);
      const message = error instanceof Error ? error.message : 'Failed to delete warehouse';
      toast.addToast('error', 'Failed to delete warehouse', message);
    }
  };

  const openEditModal = (warehouse: WarehouseWithStats) => {
    setEditingWarehouse(warehouse);
    setFormData({
      name: warehouse.name,
      code: warehouse.code || '',
      address: warehouse.address || '',
      city: warehouse.city || '',
      capacity: warehouse.capacity.toString(),
      is_active: warehouse.is_active,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      address: '',
      city: '',
      capacity: '1000',
      is_active: true,
    });
    setEditingWarehouse(null);
  };

  const columns = [
    {
      key: 'code',
      header: 'Code',
      render: (item: WarehouseWithStats) => (
        <span className="badge-secondary font-mono">{item.code || '-'}</span>
      ),
    },
    {
      key: 'name',
      header: 'Warehouse',
      sortable: true,
      render: (item: WarehouseWithStats) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg gradient-accent flex items-center justify-center">
            <WarehouseIcon className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">{item.name}</p>
            {item.city && (
              <p className="text-xs text-gray-500 dark:text-gray-400">{item.city}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (item: WarehouseWithStats) => (
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <MapPin className="w-3 h-3" />
          {[item.address, item.city].filter(Boolean).join(', ') || '-'}
        </div>
      ),
    },
    {
      key: 'stock',
      header: 'Products',
      render: (item: WarehouseWithStats) => (
        <div className="flex items-center gap-1">
          <Package className="w-4 h-4 text-gray-400" />
          <span className="font-medium">{item.product_count || 0}</span>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Capacity',
      sortable: true,
      render: (item: WarehouseWithStats) => {
        const used = item.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0;
        const percentage = Math.min((used / item.capacity) * 100, 100);
        return (
          <div className="w-32">
            <div className="flex justify-between text-xs mb-1">
              <span>{used.toLocaleString()}</span>
              <span className="text-gray-500">/ {item.capacity.toLocaleString()}</span>
            </div>
            <div className="progress-bar">
              <div
                className={`progress-fill ${
                  percentage > 90 ? 'bg-error-500' : percentage > 70 ? 'bg-warning-500' : 'bg-success-500'
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (item: WarehouseWithStats) => (
        <span className={`badge ${item.is_active ? 'badge-success' : 'badge-secondary'}`}>
          {item.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: WarehouseWithStats) => (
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
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(item.id);
            }}
            className="p-2 rounded-lg text-error-500 hover:bg-error-50 dark:hover:bg-error-900/20 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const totalCapacity = warehouses.reduce((sum, wh) => sum + wh.capacity, 0);
  const totalUsed = warehouses.reduce((sum, wh) => {
    return sum + (wh.inventory?.reduce((s, inv) => s + inv.quantity, 0) || 0);
  }, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Warehouses</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage storage locations</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Add Warehouse
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <WarehouseIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Warehouses</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {warehouses.filter((w) => w.is_active).length}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Stock Units</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {totalUsed.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-accent flex items-center justify-center">
              <BarChart className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Capacity Used</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {totalCapacity > 0 ? ((totalUsed / totalCapacity) * 100).toFixed(1) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={warehouses}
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
        title={editingWarehouse ? 'Edit Warehouse' : 'Add Warehouse'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-base"
                placeholder="e.g., Main Distribution Center"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Code
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                className="input-base"
                placeholder="e.g., WH-001"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Address
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="input-base"
                placeholder="Street address"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                City
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="input-base"
                placeholder="e.g., Los Angeles"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Capacity (units)
              </label>
              <input
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                className="input-base"
                placeholder="1000"
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Active Warehouse</span>
              </label>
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
              {editingWarehouse ? 'Update Warehouse' : 'Add Warehouse'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
