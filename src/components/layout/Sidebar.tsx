import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  Warehouse,
  BoxIcon,
  ClipboardList,
  TrendingUp,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  AlertTriangle,
  Users,
  FileText,
  QrCode,
  PiggyBank,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../../store';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: Sparkles, label: 'AI Insights', path: '/ai-insights' },
  { icon: Package, label: 'Products', path: '/products' },
  { icon: Tags, label: 'Categories', path: '/categories' },
  { icon: Truck, label: 'Suppliers', path: '/suppliers' },
  { icon: Warehouse, label: 'Warehouses', path: '/warehouses' },
  { icon: BoxIcon, label: 'Inventory', path: '/inventory' },
  { icon: ClipboardList, label: 'Purchase Orders', path: '/purchase-orders' },
  { icon: TrendingUp, label: 'Sales', path: '/sales' },
  { icon: QrCode, label: 'QR/Barcode', path: '/barcode' },
  { icon: PiggyBank, label: 'Budget', path: '/budget' },
  { icon: BarChart3, label: 'Reports', path: '/reports' },
  { icon: AlertTriangle, label: 'Alerts', path: '/alerts' },
  { icon: Bell, label: 'Notifications', path: '/notifications' },
  { icon: Users, label: 'Users', path: '/users' },
  { icon: FileText, label: 'Audit Log', path: '/audit-log' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export function Sidebar() {
  const { sidebarOpen, toggleSidebar } = useAppStore();
  const location = useLocation();

  return (
    <aside
      className={`fixed left-0 top-0 h-full z-30 transition-all duration-300 ease-out ${
        sidebarOpen ? 'w-64' : 'w-20'
      }`}
    >
      <div className="h-full glass-card rounded-none border-r border-white/10 dark:border-secondary-700/50 flex flex-col">
        <div className="p-4 border-b border-gray-100 dark:border-secondary-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
              <BoxIcon className="w-6 h-6 text-white" />
            </div>
            {sidebarOpen && (
              <div className="animate-fade-in">
                <h1 className="font-bold text-gray-900 dark:text-white">SmartStock</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">Inventory Suite</p>
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-hide">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                      isActive
                        ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-secondary-700/50'
                    }`}
                  >
                    <item.icon
                      className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                        isActive
                          ? 'text-primary-600 dark:text-primary-400'
                          : 'text-gray-500 dark:text-gray-500'
                      }`}
                    />
                    {sidebarOpen && (
                      <span className="font-medium text-sm animate-fade-in">{item.label}</span>
                    )}
                    {isActive && (
                      <div className="absolute left-0 w-1 h-8 bg-primary-500 rounded-r-full" />
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-gray-100 dark:border-secondary-700/50">
          <button
            onClick={toggleSidebar}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl
                       bg-gray-100 dark:bg-secondary-700/50 text-gray-600 dark:text-gray-300
                       hover:bg-gray-200 dark:hover:bg-secondary-600 transition-colors"
          >
            {sidebarOpen ? (
              <>
                <ChevronLeft className="w-5 h-5" />
                <span className="text-sm font-medium">Collapse</span>
              </>
            ) : (
              <ChevronRight className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
