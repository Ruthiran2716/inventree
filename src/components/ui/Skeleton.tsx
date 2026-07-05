import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: LucideIcon;
  gradient: string;
  loading?: boolean;
}

export function StatCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  gradient,
  loading = false,
}: StatCardProps) {
  if (loading) {
    return (
      <div className="stat-card">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="skeleton w-24 h-4" />
            <div className="skeleton w-20 h-8" />
            <div className="skeleton w-16 h-3" />
          </div>
          <div className="skeleton w-14 h-14 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="stat-card group hover:shadow-lg transition-shadow duration-300">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
          <p className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {change !== undefined && (
            <p
              className={`text-sm font-medium ${
                change >= 0 ? 'text-success-600 dark:text-success-400' : 'text-error-600 dark:text-error-400'
              }`}
            >
              {change >= 0 ? '+' : ''}
              {change.toFixed(1)}% {changeLabel || 'from last period'}
            </p>
          )}
        </div>
        <div
          className={`w-14 h-14 rounded-xl ${gradient} flex items-center justify-center
                     shadow-lg group-hover:scale-110 transition-transform duration-300`}
        >
          <Icon className="w-7 h-7 text-white" />
        </div>
      </div>
    </div>
  );
}
