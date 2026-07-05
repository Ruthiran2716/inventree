import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Search,
  Sun,
  Moon,
  Menu,
  User,
  LogOut,
  Settings,
  ChevronDown,
} from 'lucide-react';
import { useAppStore } from '../../store';
import { useAuth } from '../../lib/auth';

export function Header() {
  const { darkMode, toggleDarkMode, toggleSidebar, notifications } = useAppStore();
  const { profile, signOut } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-20 h-16 glass border-b border-white/10 dark:border-secondary-700/50">
      <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 rounded-xl bg-gray-100 dark:bg-secondary-700/50
                       text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-secondary-600"
          >
            <Menu className="w-5 h-5" />
          </button>

          <form onSubmit={handleSearch} className="relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, suppliers..."
              className="w-64 lg:w-80 pl-10 pr-4 py-2 rounded-xl border border-gray-200 dark:border-secondary-600
                       bg-white dark:bg-secondary-800 text-gray-900 dark:text-gray-100
                       placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50
                       focus:border-primary-500 transition-all"
            />
          </form>
        </div>

        <div className="flex items-center gap-2 lg:gap-4">
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-xl bg-gray-100 dark:bg-secondary-700/50
                       text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-secondary-600
                       transition-colors"
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-xl bg-gray-100 dark:bg-secondary-700/50
                       text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-secondary-600
                       transition-colors"
            >
              <Bell className="w-5 h-5" />
              {notifications > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-error-500 text-white
                               text-xs font-bold flex items-center justify-center animate-scale-in">
                  {notifications}
                </span>
              )}
            </button>

            {showNotifications && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowNotifications(false)}
                />
                <div className="absolute right-0 mt-2 w-80 glass-card-lg rounded-xl shadow-xl z-50 animate-scale-in">
                  <div className="p-4 border-b border-gray-100 dark:border-secondary-700">
                    <h3 className="font-semibold text-gray-900 dark:text-white">Notifications</h3>
                  </div>
                  <div className="max-h-80 overflow-y-auto p-2">
                    <div className="p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-secondary-700/50 cursor-pointer">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        Low Stock Alert
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Whole Milk 1L is below reorder level
                      </p>
                      <p className="text-xs text-primary-500 mt-1">2 minutes ago</p>
                    </div>
                    <div className="p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-secondary-700/50 cursor-pointer">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        Expiry Alert
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        3 products expiring within 30 days
                      </p>
                      <p className="text-xs text-primary-500 mt-1">1 hour ago</p>
                    </div>
                  </div>
                  <div className="p-3 border-t border-gray-100 dark:border-secondary-700">
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/notifications');
                      }}
                      className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                    >
                      View all notifications
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1.5 pr-3 rounded-xl
                       bg-gray-100 dark:bg-secondary-700/50 hover:bg-gray-200 dark:hover:bg-secondary-600
                       transition-colors"
            >
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <span className="hidden lg:block text-sm font-medium text-gray-700 dark:text-gray-300">
                {profile?.full_name || 'User'}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </button>

            {showUserMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowUserMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-56 glass-card-lg rounded-xl shadow-xl z-50 animate-scale-in">
                  <div className="p-3 border-b border-gray-100 dark:border-secondary-700">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {profile?.full_name || 'User'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                      {profile?.role?.replace('_', ' ') || 'Staff'}
                    </p>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        navigate('/settings');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg
                               text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-secondary-700
                               transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                      <span className="text-sm">Settings</span>
                    </button>
                    <button
                      onClick={async () => {
                        setShowUserMenu(false);
                        await signOut();
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg
                               text-error-600 dark:text-error-400 hover:bg-error-50 dark:hover:bg-error-900/20
                               transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span className="text-sm">Sign out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
