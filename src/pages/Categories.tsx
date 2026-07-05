import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Palette } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';
import { DataTable } from '../components/common/DataTable';
import { Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';

const colorOptions = [
  '#3b82f6', '#22c55e', '#ef4444', '#f59e0b', '#06b6d4',
  '#ec4899', '#8b5cf6', '#f97316', '#14b8a6', '#6366f1',
];

export function Categories() {
  const [categories, setCategories] = useState<Tables<'categories'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Tables<'categories'> | null>(null);
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3b82f6',
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
      toast.addToast('error', 'Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        name: formData.name,
        description: formData.description || null,
        color: formData.color,
      };

      if (editingCategory) {
        const { error } = await supabase
          .from('categories')
          .update(payload)
          .eq('id', editingCategory.id);
        if (error) throw error;
        toast.addToast('success', 'Category updated successfully');
      } else {
        const { error } = await supabase.from('categories').insert(payload);
        if (error) throw error;
        toast.addToast('success', 'Category created successfully');
      }

      setShowModal(false);
      resetForm();
      fetchCategories();
    } catch (error: unknown) {
      console.error('Error saving category:', error);
      const message = error instanceof Error ? error.message : 'Failed to save category';
      toast.addToast('error', 'Failed to save category', message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;

    try {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
      toast.addToast('success', 'Category deleted successfully');
      fetchCategories();
    } catch (error: unknown) {
      console.error('Error deleting category:', error);
      const message = error instanceof Error ? error.message : 'Failed to delete category';
      toast.addToast('error', 'Failed to delete category', message);
    }
  };

  const openEditModal = (category: Tables<'categories'>) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      color: category.color,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      color: '#3b82f6',
    });
    setEditingCategory(null);
  };

  const columns = [
    {
      key: 'color',
      header: '',
      render: (item: Tables<'categories'>) => (
        <div
          className="w-8 h-8 rounded-lg shadow-sm"
          style={{ backgroundColor: item.color }}
        />
      ),
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (item: Tables<'categories'>) => (
        <span className="font-medium text-gray-900 dark:text-white">{item.name}</span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (item: Tables<'categories'>) => (
        <span className="text-gray-500 dark:text-gray-400">{item.description || '-'}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: Tables<'categories'>) => (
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Categories</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage product categories</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Add Category
        </button>
      </div>

      <DataTable
        data={categories}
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
        title={editingCategory ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
              placeholder="e.g., Electronics"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-base"
              rows={3}
              placeholder="Category description..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Palette className="w-4 h-4 inline mr-1" />
              Color
            </label>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={`w-10 h-10 rounded-lg transition-all ${
                    formData.color === color ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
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
              {editingCategory ? 'Update Category' : 'Add Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
