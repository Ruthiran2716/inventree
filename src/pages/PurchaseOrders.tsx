import { useState, useEffect } from 'react';
import {
  Plus,
  Eye,
  Trash2,
  FileText,
  DollarSign,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Wand2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';
import { DataTable } from '../components/common/DataTable';
import { Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';

interface PurchaseOrderWithDetails extends Tables<'purchase_orders'> {
  suppliers?: { id: string; name: string; email: string };
  warehouses?: { id: string; name: string };
  purchase_order_items?: Tables<'purchase_order_items'>[];
}

interface ReorderSuggestion {
  product_id: string;
  product_name: string;
  sku: string;
  current_stock: number;
  reorder_level: number;
  suggested_quantity: number;
  cost_price: number;
  supplier_id: string;
  supplier_name: string;
}

const statusColors: Record<string, string> = {
  pending: 'badge-warning',
  approved: 'badge-primary',
  ordered: 'badge-secondary',
  received: 'badge-success',
  cancelled: 'badge-error',
};

const statusIcons: Record<string, React.ElementType> = {
  pending: Clock,
  approved: CheckCircle,
  ordered: FileText,
  received: Package,
  cancelled: XCircle,
};

export function PurchaseOrders() {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderWithDetails[]>([]);
  const [suppliers, setSuppliers] = useState<Tables<'suppliers'>[]>([]);
  const [warehouses, setWarehouses] = useState<Tables<'warehouses'>[]>([]);
  const [products, setProducts] = useState<Tables<'products'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrderWithDetails | null>(null);
  const [reorderSuggestions, setReorderSuggestions] = useState<ReorderSuggestion[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const toast = useToast();

  const [formData, setFormData] = useState({
    supplier_id: '',
    warehouse_id: '',
    expected_delivery: '',
    notes: '',
    items: [{ product_id: '', quantity: '', unit_cost: '' }],
  });

  useEffect(() => {
    fetchPurchaseOrders();
    fetchSuppliers();
    fetchWarehouses();
    fetchProducts();
  }, [statusFilter]);

  const fetchPurchaseOrders = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('purchase_orders')
        .select(`*, suppliers(id, name, email), warehouses(id, name), purchase_order_items(*)`)
        .order('created_at', { ascending: false });

      if (statusFilter) {
        query = query.eq('status', statusFilter as Tables<'purchase_orders'>['status']);
      }

      const { data, error } = await query;

      if (error) throw error;
      setPurchaseOrders(data || []);
    } catch (error) {
      console.error('Error fetching purchase orders:', error);
      toast.addToast('error', 'Failed to fetch purchase orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    const { data } = await supabase.from('suppliers').select('*').eq('is_active', true);
    setSuppliers(data || []);
  };

  const fetchWarehouses = async () => {
    const { data } = await supabase.from('warehouses').select('*').eq('is_active', true);
    setWarehouses(data || []);
  };

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('*').eq('is_active', true);
    setProducts(data || []);
  };

  const generateReorderSuggestions = async () => {
    try {
      // Get all products with their inventory
      const { data: inventoryData } = await supabase
        .from('inventory')
        .select('product_id, quantity, products(id, name, sku, cost_price, reorder_level, supplier_id, suppliers(name))');

      const suggestions: ReorderSuggestion[] = [];
      const productStock: Record<string, number> = {};

      inventoryData?.forEach((item) => {
        const productId = item.product_id;
        productStock[productId] = (productStock[productId] || 0) + item.quantity;
      });

      const processedProducts = new Set<string>();
      inventoryData?.forEach((item) => {
        const productId = item.product_id;
        if (processedProducts.has(productId)) return;
        processedProducts.add(productId);

        const currentStock = productStock[productId] || 0;
        const product = item.products as unknown as Tables<'products'>;
        const supplier = item.products as unknown as { suppliers?: { name: string } };

        if (currentStock < (product?.reorder_level || 10) && product) {
          suggestions.push({
            product_id: productId,
            product_name: product.name,
            sku: product.sku,
            current_stock: currentStock,
            reorder_level: product.reorder_level,
            suggested_quantity: Math.max(0, (product.reorder_level * 3) - currentStock),
            cost_price: product.cost_price,
            supplier_id: product.supplier_id || '',
            supplier_name: supplier.suppliers?.name || 'Unknown',
          });
        }
      });

      setReorderSuggestions(suggestions);
      setShowGenerateModal(true);
    } catch (error) {
      console.error('Error generating suggestions:', error);
      toast.addToast('error', 'Failed to generate suggestions');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const poNumber = `PO-${new Date().getFullYear()}-${String(purchaseOrders.length + 1).padStart(3, '0')}`;

      // Calculate total
      let totalAmount = 0;
      const items = formData.items.map((item) => {
        const qty = parseInt(item.quantity) || 0;
        const cost = parseFloat(item.unit_cost) || 0;
        const total = qty * cost;
        totalAmount += total;
        return {
          product_id: item.product_id,
          quantity: qty,
          unit_cost: cost,
          total_cost: total,
        };
      });

      const { data: po, error: poError } = await supabase
        .from('purchase_orders')
        .insert({
          po_number: poNumber,
          supplier_id: formData.supplier_id,
          warehouse_id: formData.warehouse_id,
          expected_delivery: formData.expected_delivery || null,
          notes: formData.notes || null,
          total_amount: totalAmount,
          status: 'pending',
        })
        .select()
        .single();

      if (poError) throw poError;

      // Insert items
      const { error: itemsError } = await supabase.from('purchase_order_items').insert(
        items.map((item) => ({
          ...item,
          po_id: po.id,
        }))
      );

      if (itemsError) throw itemsError;

      toast.addToast('success', 'Purchase order created successfully');
      setShowModal(false);
      resetForm();
      fetchPurchaseOrders();
    } catch (error: unknown) {
      console.error('Error creating PO:', error);
      const message = error instanceof Error ? error.message : 'Failed to create purchase order';
      toast.addToast('error', 'Failed to create purchase order', message);
    }
  };

  const updateStatus = async (id: string, status: Tables<'purchase_orders'>['status']) => {
    try {
      const { error } = await supabase
        .from('purchase_orders')
        .update({ status })
        .eq('id', id);

      if (error) throw error;

      if (status === 'received') {
        // Update inventory for received items
        const { data: items } = await supabase
          .from('purchase_order_items')
          .select('*')
          .eq('po_id', id);

        if (items) {
          const { data: po } = await supabase
            .from('purchase_orders')
            .select('warehouse_id')
            .eq('id', id)
            .single();

          for (const item of items) {
            // Check if inventory record exists
            const { data: existing } = await supabase
              .from('inventory')
              .select('id, quantity')
              .eq('product_id', item.product_id)
              .eq('warehouse_id', po?.warehouse_id)
              .maybeSingle();

            if (existing) {
              await supabase
                .from('inventory')
                .update({
                  quantity: existing.quantity + item.received_quantity,
                  last_stocked_at: new Date().toISOString(),
                })
                .eq('id', existing.id);
            } else {
              await supabase.from('inventory').insert({
                product_id: item.product_id,
                warehouse_id: po?.warehouse_id,
                quantity: item.received_quantity,
                last_stocked_at: new Date().toISOString(),
              });
            }
          }
        }
      }

      toast.addToast('success', `PO status updated to ${status}`);
      fetchPurchaseOrders();
    } catch (error: unknown) {
      console.error('Error updating status:', error);
      const message = error instanceof Error ? error.message : 'Failed to update status';
      toast.addToast('error', 'Failed to update status', message);
    }
  };

  const resetForm = () => {
    setFormData({
      supplier_id: '',
      warehouse_id: '',
      expected_delivery: '',
      notes: '',
      items: [{ product_id: '', quantity: '', unit_cost: '' }],
    });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { product_id: '', quantity: '', unit_cost: '' }],
    });
  };

  const removeItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index),
    });
  };

  const updateItem = (index: number, field: string, value: string) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const columns = [
    {
      key: 'po_number',
      header: 'PO Number',
      sortable: true,
      render: (item: PurchaseOrderWithDetails) => (
        <span className="font-mono font-medium text-gray-900 dark:text-white">
          {item.po_number}
        </span>
      ),
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (item: PurchaseOrderWithDetails) => (
        <span className="text-gray-700 dark:text-gray-300">{item.suppliers?.name}</span>
      ),
    },
    {
      key: 'warehouse',
      header: 'Warehouse',
      render: (item: PurchaseOrderWithDetails) => (
        <span className="text-gray-700 dark:text-gray-300">{item.warehouses?.name}</span>
      ),
    },
    {
      key: 'total_amount',
      header: 'Amount',
      sortable: true,
      render: (item: PurchaseOrderWithDetails) => (
        <span className="font-medium text-gray-900 dark:text-white">
          ${item.total_amount.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: PurchaseOrderWithDetails) => {
        const Icon = statusIcons[item.status] || Clock;
        return (
          <span className={`badge ${statusColors[item.status]} flex items-center gap-1`}>
            <Icon className="w-3 h-3" />
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </span>
        );
      },
    },
    {
      key: 'expected_delivery',
      header: 'Expected',
      render: (item: PurchaseOrderWithDetails) => (
        <span className="text-gray-600 dark:text-gray-400">
          {item.expected_delivery
            ? new Date(item.expected_delivery).toLocaleDateString()
            : '-'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: PurchaseOrderWithDetails) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedOrder(item);
              setShowViewModal(true);
            }}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-secondary-700 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
          {item.status === 'pending' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateStatus(item.id, 'approved');
              }}
              className="p-2 rounded-lg text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 transition-colors"
            >
              <CheckCircle className="w-4 h-4" />
            </button>
          )}
          {item.status === 'approved' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateStatus(item.id, 'ordered');
              }}
              className="p-2 rounded-lg text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
            >
              <FileText className="w-4 h-4" />
            </button>
          )}
          {item.status === 'ordered' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateStatus(item.id, 'received');
              }}
              className="p-2 rounded-lg text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 transition-colors"
            >
              <Package className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const pendingCount = purchaseOrders.filter((po) => po.status === 'pending').length;
  const orderedCount = purchaseOrders.filter((po) => po.status === 'ordered').length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Orders</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage procurement orders</p>
        </div>
        <div className="flex gap-2">
          <button onClick={generateReorderSuggestions} className="btn-warning">
            <Wand2 className="w-5 h-5" />
            Auto Generate
          </button>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-5 h-5" />
            New Order
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-warning flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Pending</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{pendingCount}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Ordered</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{orderedCount}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-success flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Value</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                ${purchaseOrders.reduce((sum, po) => sum + po.total_amount, 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-accent flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Items to Reorder</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{reorderSuggestions.length || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="glass-card p-4">
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-base"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="ordered">Ordered</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <DataTable
        data={purchaseOrders}
        columns={columns}
        loading={loading}
        pageSize={10}
      />

      {/* Create PO Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title="Create Purchase Order"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Supplier *
              </label>
              <select
                required
                value={formData.supplier_id}
                onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                className="input-base"
              >
                <option value="">Select Supplier</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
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
              >
                <option value="">Select Warehouse</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Expected Delivery
              </label>
              <input
                type="date"
                value={formData.expected_delivery}
                onChange={(e) => setFormData({ ...formData, expected_delivery: e.target.value })}
                className="input-base"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Items
              </label>
              <button type="button" onClick={addItem} className="btn-ghost text-sm">
                <Plus className="w-4 h-4" />
                Add Item
              </button>
            </div>

            {formData.items.map((item, index) => (
              <div key={index} className="flex gap-2 items-start">
                <select
                  value={item.product_id}
                  onChange={(e) => updateItem(index, 'product_id', e.target.value)}
                  className="input-base flex-1"
                  required
                >
                  <option value="">Select Product</option>
                  {products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name} (${prod.cost_price})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  className="input-base w-20"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Cost"
                  value={item.unit_cost}
                  onChange={(e) => updateItem(index, 'unit_cost', e.target.value)}
                  className="input-base w-24"
                  required
                />
                {formData.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="p-2 text-error-500 hover:bg-error-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="input-base"
              rows={2}
              placeholder="Additional notes..."
            />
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
              Create Order
            </button>
          </div>
        </form>
      </Modal>

      {/* View PO Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setSelectedOrder(null);
        }}
        title={`Purchase Order: ${selectedOrder?.po_number}`}
        size="lg"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Supplier</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {selectedOrder.suppliers?.name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Warehouse</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {selectedOrder.warehouses?.name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Status</p>
                <span className={`badge ${statusColors[selectedOrder.status]}`}>
                  {selectedOrder.status}
                </span>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  ${selectedOrder.total_amount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Expected Delivery</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {selectedOrder.expected_delivery
                    ? new Date(selectedOrder.expected_delivery).toLocaleDateString()
                    : 'Not set'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Created</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {new Date(selectedOrder.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {selectedOrder.purchase_order_items && selectedOrder.purchase_order_items.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Items</h4>
                <div className="glass-card p-3 space-y-2">
                  {selectedOrder.purchase_order_items.map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span>{item.product_id}</span>
                      <span>
                        {item.quantity} x ${item.unit_cost.toFixed(2)} = ${item.total_cost.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedOrder.notes && (
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Notes</p>
                <p className="text-gray-700 dark:text-gray-300">{selectedOrder.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Auto Generate Modal */}
      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="Reorder Suggestions"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-400">
            The following products are below reorder level and need restocking.
          </p>

          {reorderSuggestions.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 text-success-500 mx-auto mb-2" />
              <p className="text-gray-500 dark:text-gray-400">All products are well stocked!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {reorderSuggestions.map((item) => (
                <div
                  key={item.product_id}
                  className="glass-card p-3 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{item.product_name}</p>
                    <p className="text-sm text-gray-500">{item.sku}</p>
                    <div className="flex gap-4 mt-1 text-xs">
                      <span className="text-error-500">Stock: {item.current_stock}</span>
                      <span className="text-warning-500">Min: {item.reorder_level}</span>
                      <span className="text-success-500">Suggest: {item.suggested_quantity}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900 dark:text-white">
                      ${(item.suggested_quantity * item.cost_price).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-500">{item.supplier_name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-secondary-700">
            <button onClick={() => setShowGenerateModal(false)} className="btn-secondary">
              Close
            </button>
            {reorderSuggestions.length > 0 && (
              <button
                onClick={() => {
                  setShowGenerateModal(false);
                  setShowModal(true);
                  // Pre-fill with suggestions
                }}
                className="btn-primary"
              >
                Create POs
              </button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
