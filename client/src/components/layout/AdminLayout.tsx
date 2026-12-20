import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Users,
  Tractor,
  Tag,
  MapPin,
  Upload,
  ClipboardList,
  BarChart3,
  LogOut,
  Menu,
  ChevronRight,
  Handshake,
  ShieldCheck,
} from 'lucide-react';
import { NotificationBell } from '@/components/ui/NotificationBell';
import { cn } from '@/lib/utils';

export function AdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const adminRaw = localStorage.getItem('kr_admin');
  const currentAdmin = adminRaw ? JSON.parse(adminRaw) : null;
  const isSuperAdmin = currentAdmin?.role === 'super_admin';

  const handleLogout = () => {
    localStorage.removeItem('kr_access_token');
    localStorage.removeItem('kr_admin');
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin', label: 'admin.dashboard', defaultLabel: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/transactions', label: 'admin.transactions', defaultLabel: 'Transactions', icon: Handshake },
    { to: '/admin/suppliers', label: 'admin.suppliers', defaultLabel: 'Suppliers', icon: Users },
    { to: '/admin/equipment', label: 'admin.equipment', defaultLabel: 'Equipment', icon: Tractor },
    { to: '/admin/categories', label: 'admin.categories', defaultLabel: 'Categories', icon: Tag },
    { to: '/admin/locations', label: 'admin.locations', defaultLabel: 'Locations', icon: MapPin },
    { to: '/admin/import', label: 'admin.import', defaultLabel: 'Import Data', icon: Upload },
    { to: '/admin/requests', label: 'admin.requests', defaultLabel: 'Requests', icon: ClipboardList },
    { to: '/admin/analytics', label: 'admin.analytics', defaultLabel: 'Analytics', icon: BarChart3 },
    ...(isSuperAdmin
      ? [{ to: '/admin/admins', label: 'admin.admins', defaultLabel: 'Admins', icon: ShieldCheck }]
      : []),
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-gray-100">
        <Link to="/admin" className="flex items-center gap-2">
          <div className="h-8 w-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <Tractor size={18} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-gray-900 text-sm leading-none">KrushiRent</p>
            <p className="text-xs text-gray-400 leading-none mt-0.5">
              {isSuperAdmin ? 'Super Admin' : 'Admin Panel'}
            </p>
          </div>
        </Link>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, label, defaultLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={isActive ? 'text-brand-600' : 'text-gray-400'} />
                <span>{t(label, { defaultValue: defaultLabel })}</span>
                {isActive && <ChevronRight size={14} className="ml-auto text-brand-400" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
        >
          <LogOut size={18} />
          {t('admin.logout', { defaultValue: 'Logout' })}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-white border-r border-gray-100 shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative flex flex-col w-64 bg-white z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Admin topbar */}
        <header className="h-14 bg-white border-b border-gray-100 flex items-center justify-between px-4 gap-3 shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
          >
            <Menu size={20} />
          </button>

          <div className="flex items-center gap-3 ml-auto">
            <NotificationBell />
            <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full border border-gray-200">
              {currentAdmin?.name || 'KrushiRent Admin'} ({currentAdmin?.role || 'admin'})
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
