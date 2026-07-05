import { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Star,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';
import { DataTable } from '../components/common/DataTable';
import { Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';

interface SupplierWithRating extends Tables<'suppliers'> {
  supplier_ratings?: Tables<'supplier_ratings'>[];
}

export function Suppliers() {
  const [suppliers, setSuppliers] = useState<SupplierWithRating[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierWithRating | null>(null);
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: 'USA',
    tax_id: '',
    payment_terms: '30',
    notes: '',
    is_active: true,
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('suppliers')
        .select('*, supplier_ratings(*)')
        .order('name', { ascending: true });

      if (error) throw error;
      setSuppliers(data || []);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      toast.addToast('error', 'Failed to fetch suppliers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        name: formData.name,
        contact_person: formData.contact_person || null,
        email: formData.email || null,
        phone: formData.phone || null,
        address: formData.address || null,
        city: formData.city || null,
        country: formData.country,
        tax_id: formData.tax_id || null,
        payment_terms: parseInt(formData.payment_terms) || 30,
        notes: formData.notes || null,
        is_active: formData.is_active,
      };

      if (editingSupplier) {
        const { error } = await supabase
          .from('suppliers')
          .update(payload)
          .eq('id', editingSupplier.id);
        if (error) throw error;
        toast.addToast('success', 'Supplier updated successfully');
      } else {
        const { error } = await supabase.from('suppliers').insert(payload);
        if (error) throw error;
        toast.addToast('success', 'Supplier created successfully');
      }

      setShowModal(false);
      resetForm();
      fetchSuppliers();
    } catch (error: unknown) {
      console.error('Error saving supplier:', error);
      const message = error instanceof Error ? error.message : 'Failed to save supplier';
      toast.addToast('error', 'Failed to save supplier', message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this supplier?')) return;

    try {
      const { error } = await supabase.from('suppliers').delete().eq('id', id);
      if (error) throw error;
      toast.addToast('success', 'Supplier deleted successfully');
      fetchSuppliers();
    } catch (error: unknown) {
      console.error('Error deleting supplier:', error);
      const message = error instanceof Error ? error.message : 'Failed to delete supplier';
      toast.addToast('error', 'Failed to delete supplier', message);
    }
  };

  const openEditModal = (supplier: SupplierWithRating) => {
    setEditingSupplier(supplier);
    setFormData({
      name: supplier.name,
      contact_person: supplier.contact_person || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      city: supplier.city || '',
      country: supplier.country,
      tax_id: supplier.tax_id || '',
      payment_terms: supplier.payment_terms.toString(),
      notes: supplier.notes || '',
      is_active: supplier.is_active,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      contact_person: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      country: 'USA',
      tax_id: '',
      payment_terms: '30',
      notes: '',
      is_active: true,
    });
    setEditingSupplier(null);
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= Math.round(rating)
                ? 'text-warning-400 fill-warning-400'
                : 'text-gray-300 dark:text-gray-600'
            }`}
          />
        ))}
      </div>
    );
  };

  const columns = [
    {
      key: 'name',
      header: 'Supplier',
      sortable: true,
      render: (item: SupplierWithRating) => (
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{item.name}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{item.contact_person}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (item: SupplierWithRating) => (
        <div className="space-y-1">
          {item.email && (
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <Mail className="w-3 h-3" />
              {item.email}
            </div>
          )}
          {item.phone && (
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <Phone className="w-3 h-3" />
              {item.phone}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (item: SupplierWithRating) => (
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <MapPin className="w-3 h-3" />
          {item.city || item.country}
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Performance',
      render: (item: SupplierWithRating) => {
        const rating = item.supplier_ratings?.[0];
        if (!rating) return <span className="text-gray-400">No ratings</span>;
        const avgRating = (rating.delivery_rating + rating.quality_rating + rating.communication_rating) / 3;
        return (
          <div className="space-y-1">
            {renderStars(avgRating)}
            <p className="text-xs text-gray-500">
              {rating.on_time_deliveries}/{rating.total_deliveries} on-time
            </p>
          </div>
        );
      },
    },
    {
      key: 'payment_terms',
      header: 'Terms',
      sortable: true,
      render: (item: SupplierWithRating) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Net {item.payment_terms} days
        </span>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (item: SupplierWithRating) => (
        <span className={`badge ${item.is_active ? 'badge-success' : 'badge-secondary'}`}>
          {item.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: SupplierWithRating) => (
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

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Suppliers</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage your supplier relationships</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Add Supplier
        </button>
      </div>

      {/* Supplier Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Suppliers</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {suppliers.filter((s) => s.is_active).length}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center">
              <Star className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Avg. Rating</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {suppliers.length > 0
                  ? (
                      suppliers.reduce((sum, s) => {
                        const rating = s.supplier_ratings?.[0];
                        if (!rating) return sum;
                        return sum + (rating.delivery_rating + rating.quality_rating + rating.communication_rating) / 3;
                      }, 0) / suppliers.length
                    ).toFixed(1)
                  : '0.0'}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-accent flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Avg. Delivery</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {suppliers.length > 0
                  ? Math.round(
                      suppliers.reduce((sum, s) => {
                        const rating = s.supplier_ratings?.[0];
                        return sum + (rating?.average_delivery_days || 0);
                      }, 0) / suppliers.length
                    )
                  : 0} days
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-warning flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">On-Time Rate</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {suppliers.length > 0
                  ? Math.round(
                      (suppliers.reduce((sum, s) => {
                        const rating = s.supplier_ratings?.[0];
                        if (!rating) return sum;
                        return sum + rating.on_time_deliveries;
                      }, 0) /
                        suppliers.reduce((sum, s) => {
                          const rating = s.supplier_ratings?.[0];
                          return sum + (rating?.total_deliveries || 0);
                        }, 0)) *
                        100
                    )
                  : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={suppliers}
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
        title={editingSupplier ? 'Edit Supplier' : 'Add Supplier'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-base"
                placeholder="e.g., TechSource Inc"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Contact Person
              </label>
              <input
                type="text"
                value={formData.contact_person}
                onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                className="input-base"
                placeholder="e.g., John Smith"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-base"
                placeholder="e.g., contact@supplier.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-base"
                placeholder="e.g., +1-555-0100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Payment Terms (days)
              </label>
              <input
                type="number"
                min="0"
                value={formData.payment_terms}
                onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                className="input-base"
                placeholder="30"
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
                Country
              </label>
              <input
                type="text"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="input-base"
                placeholder="e.g., USA"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tax ID
              </label>
              <input
                type="text"
                value={formData.tax_id}
                onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                className="input-base"
                placeholder="e.g., XX-XXXXXXX"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input-base"
                rows={3}
                placeholder="Additional notes about this supplier..."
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
                <span className="text-sm text-gray-700 dark:text-gray-300">Active Supplier</span>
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
              {editingSupplier ? 'Update Supplier' : 'Add Supplier'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
