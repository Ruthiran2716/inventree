import { useState, useEffect } from 'react';
import { PiggyBank, Plus, Edit2, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Tables } from '../lib/supabase';
import { Modal } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface BudgetWithSpent extends Tables<'budget_settings'> {
  spent: number;
}

export function Budget() {
  const [budgets, setBudgets] = useState<BudgetWithSpent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Tables<'budget_settings'> | null>(null);
  const toast = useToast();

  const [formData, setFormData] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    total_budget: '',
  });

  useEffect(() => {
    fetchBudgets();
  }, []);

  const fetchBudgets = async () => {
    try {
      setLoading(true);

      // Get budget settings
      const { data: budgetData, error } = await supabase
        .from('budget_settings')
        .select('*')
        .order('year', { ascending: false })
        .order('month', { ascending: false });

      if (error) throw error;

      // Calculate spent amount from received purchase orders for each month
      const budgetsWithSpent: BudgetWithSpent[] = await Promise.all(
        (budgetData || []).map(async (budget) => {
          const startDate = new Date(budget.year, budget.month - 1, 1);
          const endDate = new Date(budget.year, budget.month, 0);

          const { data: orders } = await supabase
            .from('purchase_orders')
            .select('total_amount')
            .eq('status', 'received')
            .gte('actual_delivery', startDate.toISOString())
            .lte('actual_delivery', endDate.toISOString());

          const spent = orders?.reduce((sum, order) => sum + order.total_amount, 0) || 0;
          return { ...budget, spent };
        })
      );

      setBudgets(budgetsWithSpent);
    } catch (error) {
      console.error('Error fetching budgets:', error);
      toast.addToast('error', 'Failed to fetch budget data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        month: formData.month,
        year: formData.year,
        total_budget: parseFloat(formData.total_budget) || 0,
      };

      if (editingBudget) {
        const { error } = await supabase
          .from('budget_settings')
          .update({ total_budget: payload.total_budget })
          .eq('id', editingBudget.id);
        if (error) throw error;
        toast.addToast('success', 'Budget updated successfully');
      } else {
        const { error } = await supabase.from('budget_settings').insert(payload);
        if (error) throw error;
        toast.addToast('success', 'Budget created successfully');
      }

      setShowModal(false);
      resetForm();
      fetchBudgets();
    } catch (error: unknown) {
      console.error('Error saving budget:', error);
      const message = error instanceof Error ? error.message : 'Failed to save budget';
      toast.addToast('error', 'Failed to save budget', message);
    }
  };

  const openEditModal = (budget: Tables<'budget_settings'>) => {
    setEditingBudget(budget);
    setFormData({
      month: budget.month,
      year: budget.year,
      total_budget: budget.total_budget.toString(),
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      total_budget: '',
    });
    setEditingBudget(null);
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const currentMonth = budgets.find(
    (b) => b.month === new Date().getMonth() + 1 && b.year === new Date().getFullYear()
  );

  const chartData = {
    labels: budgets.slice(0, 6).reverse().map((b) => months[b.month - 1]),
    datasets: [
      {
        label: 'Budget',
        data: budgets.slice(0, 6).reverse().map((b) => b.total_budget),
        backgroundColor: 'rgba(59, 130, 246, 0.5)',
        borderColor: '#3b82f6',
        borderWidth: 1,
      },
      {
        label: 'Spent',
        data: budgets.slice(0, 6).reverse().map((b) => b.spent),
        backgroundColor: 'rgba(34, 197, 94, 0.5)',
        borderColor: '#22c55e',
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Budget Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Track your procurement spending</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Set Budget
        </button>
      </div>

      {/* Current Month Summary */}
      {currentMonth && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl gradient-success flex items-center justify-center">
                <PiggyBank className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {months[currentMonth.month - 1]} {currentMonth.year}
                </h2>
                <p className="text-gray-500 dark:text-gray-400">Current Month Budget</p>
              </div>
            </div>
            <button
              onClick={() => openEditModal(currentMonth)}
              className="btn-ghost"
            >
              <Edit2 className="w-4 h-4" />
              Edit
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Budget</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                ${currentMonth.total_budget.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Spent</p>
              <p className="text-3xl font-bold text-error-600 dark:text-error-400">
                ${currentMonth.spent.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Remaining</p>
              <p className="text-3xl font-bold text-success-600 dark:text-success-400">
                ${(currentMonth.total_budget - currentMonth.spent).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-500 dark:text-gray-400">
                {((currentMonth.spent / currentMonth.total_budget) * 100).toFixed(1)}% used
              </span>
              <span className="text-gray-500 dark:text-gray-400">
                {((1 - currentMonth.spent / currentMonth.total_budget) * 100).toFixed(1)}% remaining
              </span>
            </div>
            <div className="progress-bar h-4">
              <div
                className={`progress-fill ${
                  currentMonth.spent / currentMonth.total_budget > 0.9
                    ? 'bg-error-500'
                    : currentMonth.spent / currentMonth.total_budget > 0.7
                    ? 'bg-warning-500'
                    : 'bg-success-500'
                }`}
                style={{
                  width: `${Math.min((currentMonth.spent / currentMonth.total_budget) * 100, 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Budget vs Spending</h3>
        <div className="h-64">
          <Bar
            data={chartData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { position: 'bottom' },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: (value) => `$${Number(value).toLocaleString()}`,
                  },
                },
              },
            }}
          />
        </div>
      </div>

      {/* Budget History */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Budget History</h3>
        <div className="space-y-3">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton w-full h-16 rounded-lg" />
            ))
          ) : budgets.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No budget history</p>
          ) : (
            budgets.map((budget) => {
              const percentage = (budget.spent / budget.total_budget) * 100;
              return (
                <div key={budget.id} className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-secondary-800">
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {months[budget.month - 1]} {budget.year}
                      </span>
                      <div className="flex items-center gap-2">
                        {percentage > 100 ? (
                          <TrendingDown className="w-5 h-5 text-error-500" />
                        ) : percentage > 80 ? (
                          <TrendingDown className="w-5 h-5 text-warning-500" />
                        ) : (
                          <TrendingUp className="w-5 h-5 text-success-500" />
                        )}
                        <span className={`font-medium ${percentage > 100 ? 'text-error-500' : 'text-gray-900 dark:text-white'}`}>
                          ${budget.spent.toLocaleString()} / ${budget.total_budget.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 progress-bar h-2">
                      <div
                        className={`progress-fill ${
                          percentage > 100
                            ? 'bg-error-500'
                            : percentage > 80
                            ? 'bg-warning-500'
                            : 'bg-success-500'
                        }`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => openEditModal(budget)}
                    className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-secondary-700"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        title={editingBudget ? 'Edit Budget' : 'Set Budget'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Month
              </label>
              <select
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: parseInt(e.target.value) })}
                className="input-base"
                disabled={!!editingBudget}
              >
                {months.map((month, index) => (
                  <option key={index} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Year
              </label>
              <select
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                className="input-base"
                disabled={!!editingBudget}
              >
                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Total Budget *
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="number"
                step="100"
                min="0"
                required
                value={formData.total_budget}
                onChange={(e) => setFormData({ ...formData, total_budget: e.target.value })}
                className="input-base pl-10"
                placeholder="50000"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-secondary-700">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingBudget ? 'Update Budget' : 'Set Budget'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
