import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Tractor,
  Handshake,
  IndianRupee,
  LogOut,
  Menu,
  ChevronRight,
  User,
  ShieldCheck,
} from "lucide-react";
import { NotificationBell } from '@/components/ui/NotificationBell';
import { cn } from '@/lib/utils';

export function SupplierLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const supplierRaw = localStorage.getItem('kr_supplier');
  const supplier = supplierRaw ? JSON.parse(supplierRaw) : null;

  const handleLogout = () => {
    localStorage.removeItem('kr_supplier_token');
    localStorage.removeItem('kr_supplier');
    navigate('/supplier/login');
  };

  const navItems = [
    { to: '/supplier', label: 'supplier_nav.dashboard', defaultLabel: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/supplier/equipment', label: 'supplier_nav.my_equipment', defaultLabel: 'My Equipment', icon: Tractor },
    { to: '/supplier/requests', label: 'supplier_nav.requests', defaultLabel: 'Requests', icon: Handshake },
    { to: '/supplier/transactions', label: 'supplier_nav.transactions', defaultLabel: 'Transactions', icon: IndianRupee },
    { to: '/supplier/profile', label: 'supplier_nav.profile', defaultLabel: 'Profile', icon: User },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo & Supplier Profile Header */}
      <div className="p-5 border-b border-gray-100 bg-emerald-950 text-white">
        <Link to="/supplier/profile" className="flex items-center gap-2.5 group">
          <div className="h-9 w-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-black shadow-sm shrink-0">
            <Tractor size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p className="font-extrabold text-sm leading-none truncate group-hover:text-emerald-200 transition-colors">
                {supplier?.supplierName || 'KrushiRent Partner'}
              </p>
              {(supplier?.verified || supplier?.verificationStatus === 'Verified') && (
                <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
              )}
            </div>
            <p className="text-[11px] text-emerald-300 leading-none mt-1 truncate">
              {supplier?.ownerName ? `${supplier.ownerName}` : 'Owner Portal'}
            </p>
          </div>
        </Link>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, defaultLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all',
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-100'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={isActive ? 'text-white' : 'text-emerald-700'} />
                <span>{t(label, { defaultValue: defaultLabel })}</span>
                {isActive && <ChevronRight size={14} className="ml-auto opacity-70" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Return to Public & Logout */}
      <div className="p-3 border-t border-gray-100 space-y-1">
        <Link
          to="/"
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-100 rounded-xl transition-colors"
        >
          <Tractor size={16} />
          {t('supplier_nav.view_public_site', { defaultValue: 'View Public Marketplace' })}
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
        >
          <LogOut size={16} />
          {t('common.logout', { defaultValue: 'Logout' })}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 shrink-0 shadow-xs">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative flex flex-col w-72 bg-white z-10 shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 gap-3 shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-gray-700 hover:bg-gray-100"
            >
              <Menu size={22} />
            </button>
            <div>
              <span className="font-extrabold text-sm sm:text-base text-gray-900 block leading-tight font-display">
                {supplier?.supplierName || 'Supplier Portal'}
              </span>
              <span className="text-[11px] text-gray-500 hidden sm:inline">
                Satara Equipment Partner
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell />
            <Link
              to="/supplier/equipment/new"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              + {t('supplier_nav.add_machine', { defaultValue: 'Add Machine' })}
            </Link>
          </div>
        </header>

        {/* Page View with padding for bottom nav on mobile */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-20 md:pb-6">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200 z-40 flex items-center justify-around px-2 shadow-lg">
          {navItems.map(({ to, label, defaultLabel, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-lg text-[10px] font-bold transition-all',
                  isActive ? 'text-emerald-700 font-extrabold' : 'text-gray-500 hover:text-gray-900'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} className={isActive ? 'text-emerald-600 scale-110' : 'text-gray-400'} />
                  <span className="truncate max-w-[64px] mt-0.5">{t(label, { defaultValue: defaultLabel })}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
