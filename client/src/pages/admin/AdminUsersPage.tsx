import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Trash2,
  Lock,
  Mail,
  User,
  X,
  Check,
  Power,
  Calendar,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { adminUserService } from '@/services/admin-user.service';
import { Skeleton } from '@/components/ui/Skeleton';
import type { AdminUser } from '@/types';
import toast from 'react-hot-toast';

interface ConfirmActionState {
  type: 'deactivate' | 'reactivate' | 'delete';
  admin: AdminUser;
}

export function AdminUsersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');

  // Confirmation Dialog State
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState | null>(null);

  const currentAdminRaw = localStorage.getItem('kr_admin');
  const currentAdmin = currentAdminRaw ? JSON.parse(currentAdminRaw) : null;
  const isSuperAdmin = currentAdmin?.role === 'super_admin';

  const { data: admins = [], isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: adminUserService.list,
    enabled: isSuperAdmin,
  });

  // Check how many active super_admins exist to determine if deactivate/delete should be blocked
  const activeSuperAdminCount = admins.filter(
    (a) => a.role === 'super_admin' && a.active !== false
  ).length;

  const createMutation = useMutation({
    mutationFn: () =>
      adminUserService.create({
        name: name.trim(),
        email: email.trim(),
        password,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setIsModalOpen(false);
      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setFormError('');
      toast.success('Admin user added successfully');
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err?.message || 'Failed to create admin';
      setFormError(msg);
      toast.error(msg);
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      adminUserService.update(id, { active }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setConfirmAction(null);
      toast.success(
        vars.active ? 'Admin account reactivated' : 'Admin account deactivated'
      );
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update admin status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminUserService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setConfirmAction(null);
      toast.success('Admin user removed successfully');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to delete admin');
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Name is required');
      return;
    }
    if (!email.trim()) {
      setFormError('Email is required');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match');
      return;
    }

    createMutation.mutate();
  };

  const handleConfirmAction = () => {
    if (!confirmAction) return;

    if (confirmAction.type === 'deactivate') {
      toggleActiveMutation.mutate({ id: confirmAction.admin.id, active: false });
    } else if (confirmAction.type === 'reactivate') {
      toggleActiveMutation.mutate({ id: confirmAction.admin.id, active: true });
    } else if (confirmAction.type === 'delete') {
      deleteMutation.mutate(confirmAction.admin.id);
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="card p-12 text-center space-y-3 bg-white border-red-200">
        <ShieldAlert size={40} className="mx-auto text-red-500" />
        <h2 className="text-xl font-black text-gray-900">Access Restricted</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Administrator management is restricted to accounts with the Super-Admin role.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 font-display">
            {t('admin.admins_title', 'Administrator Accounts & Governance')}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            {t('admin.admins_desc', 'Manage administrative access, provision sub-admin accounts, and control system roles.')}
          </p>
        </div>

        <button
          onClick={() => {
            setFormError('');
            setIsModalOpen(true);
          }}
          className="btn-primary bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-4 rounded-2xl flex items-center gap-2 shadow-xs active:scale-95 transition-all text-xs sm:text-sm self-start sm:self-auto"
        >
          <UserPlus size={16} />
          <span>{t('admin.add_admin', 'Add Administrator')}</span>
        </button>
      </div>

      {/* Admins Table Card */}
      <div className="card bg-white border border-gray-200/90 rounded-3xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : admins.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <User size={36} className="mx-auto text-gray-300 mb-2" />
            <p className="font-bold text-gray-700">No Administrators Found</p>
            <p className="text-xs text-gray-400 mt-1">Add your first sub-administrator above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">{t('admin.admin_name', 'Admin Name')}</th>
                  <th className="py-3 px-4">{t('admin.admin_email', 'Email')}</th>
                  <th className="py-3 px-4">{t('admin.admin_role', 'Role')}</th>
                  <th className="py-3 px-4">{t('admin.admin_status', 'Status')}</th>
                  <th className="py-3 px-4">{t('admin.admin_created', 'Created')}</th>
                  <th className="py-3 px-4">{t('admin.admin_last_login', 'Last Login')}</th>
                  <th className="py-3 px-4 text-right">{t('admin.actions', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {admins.map((adm: AdminUser) => {
                  const isSelf = adm.id === currentAdmin?.id;
                  const isActive = adm.active !== false;
                  const isFinalSuperAdmin =
                    adm.role === 'super_admin' && isActive && activeSuperAdminCount <= 1;

                  // Format createdBy display if populated as object
                  const createdByName =
                    typeof adm.createdBy === 'object' && adm.createdBy?.name
                      ? adm.createdBy.name
                      : null;

                  return (
                    <tr key={adm.id} className="hover:bg-gray-50/80 transition-colors">
                      {/* Name & Avatar */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div
                            className={`h-8 w-8 rounded-full font-bold flex items-center justify-center text-xs ${
                              adm.role === 'super_admin'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {adm.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-gray-900">{adm.name}</span>
                              {isSelf && (
                                <span className="bg-gray-100 text-gray-600 text-[10px] px-1.5 py-0.5 rounded font-bold">
                                  You
                                </span>
                              )}
                            </div>
                            {createdByName && (
                              <p className="text-[10px] text-gray-400">
                                {t('admin.admin_created_by', 'Created by')}: {createdByName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4 text-gray-600 font-mono text-xs">{adm.email}</td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-bold text-[10px] px-2 py-0.5 rounded-md uppercase tracking-wider ${
                            adm.role === 'super_admin'
                              ? 'bg-purple-100 text-purple-800 border border-purple-200'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                          }`}
                        >
                          <ShieldCheck size={11} />
                          {adm.role.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isActive ? 'bg-emerald-600' : 'bg-red-600'
                            }`}
                          />
                          {isActive
                            ? t('admin.admin_active', 'Active')
                            : t('admin.admin_inactive', 'Inactive')}
                        </span>
                      </td>

                      {/* Created At */}
                      <td className="py-3.5 px-4 text-gray-500 text-xs">
                        <div className="flex items-center gap-1">
                          <Calendar size={12} className="text-gray-400" />
                          <span>
                            {adm.createdAt
                              ? new Date(adm.createdAt).toLocaleDateString()
                              : '—'}
                          </span>
                        </div>
                      </td>

                      {/* Last Login */}
                      <td className="py-3.5 px-4 text-gray-400 text-xs">
                        {adm.lastLogin
                          ? new Date(adm.lastLogin).toLocaleDateString()
                          : 'Never'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Toggle Active/Deactivate */}
                          {isActive ? (
                            <button
                              disabled={isSelf || isFinalSuperAdmin}
                              onClick={() =>
                                setConfirmAction({ type: 'deactivate', admin: adm })
                              }
                              title={
                                isSelf
                                  ? 'Cannot deactivate your own account'
                                  : isFinalSuperAdmin
                                  ? 'Cannot deactivate the final active super-admin'
                                  : t('admin.admin_deactivate', 'Deactivate')
                              }
                              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                                isSelf || isFinalSuperAdmin
                                  ? 'text-gray-300 cursor-not-allowed'
                                  : 'text-amber-700 hover:bg-amber-50 hover:text-amber-800'
                              }`}
                            >
                              <Power size={14} />
                              <span className="hidden sm:inline">
                                {t('admin.admin_deactivate', 'Deactivate')}
                              </span>
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                setConfirmAction({ type: 'reactivate', admin: adm })
                              }
                              title={t('admin.admin_reactivate', 'Reactivate')}
                              className="p-1.5 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex items-center gap-1"
                            >
                              <Power size={14} />
                              <span className="hidden sm:inline">
                                {t('admin.admin_reactivate', 'Reactivate')}
                              </span>
                            </button>
                          )}

                          {/* Delete Action */}
                          <button
                            disabled={isSelf || isFinalSuperAdmin}
                            onClick={() =>
                              setConfirmAction({ type: 'delete', admin: adm })
                            }
                            title={
                              isSelf
                                ? 'Cannot remove your own account'
                                : isFinalSuperAdmin
                                ? 'Cannot remove the final active super-admin'
                                : t('admin.admin_delete', 'Delete')
                            }
                            className={`p-1.5 rounded-lg text-xs transition-colors ${
                              isSelf || isFinalSuperAdmin
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                            }`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Admin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gray-900 text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold">
                  <UserPlus size={16} />
                </div>
                <h3 className="font-extrabold text-base font-display">
                  {t('admin.add_admin', 'Add Administrator')}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full hover:bg-gray-800 text-gray-400"
              >
                <X size={18} />
              </button>
            </div>

            {/* Error banner */}
            {formError && (
              <div className="mx-5 mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-3.5">
              {/* Name */}
              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <User size={13} className="text-gray-400" />
                  <span>{t('admin.admin_name', 'Full Name')} *</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g. Anand Shinde"
                  className="input text-sm py-2"
                />
              </div>

              {/* Email */}
              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Mail size={13} className="text-gray-400" />
                  <span>{t('admin.admin_email', 'Email Address')} *</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="admin@krushirent.com"
                  className="input text-sm py-2"
                />
              </div>

              {/* Password */}
              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Lock size={13} className="text-gray-400" />
                  <span>Password *</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Min 6 characters"
                  className="input text-sm py-2"
                />
              </div>

              {/* Confirm Password */}
              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Lock size={13} className="text-gray-400" />
                  <span>Confirm Password *</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Re-enter password"
                  className="input text-sm py-2"
                />
              </div>

              {/* Notice */}
              <div className="p-3 bg-gray-50 rounded-xl text-[11px] text-gray-500 flex items-start gap-2">
                <Info size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                <span>
                  New accounts are created with the <strong>Admin</strong> role. Passwords are securely hashed and never displayed.
                </span>
              </div>

              {/* Submit */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="w-full btn-primary bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all text-sm"
                >
                  <Check size={16} />
                  <span>{createMutation.isPending ? 'Creating Account...' : 'Add Administrator'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmAction.type === 'delete'
                    ? 'bg-red-100 text-red-600'
                    : confirmAction.type === 'deactivate'
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-emerald-100 text-emerald-600'
                }`}
              >
                {confirmAction.type === 'delete' ? (
                  <Trash2 size={20} />
                ) : confirmAction.type === 'deactivate' ? (
                  <Power size={20} />
                ) : (
                  <Check size={20} />
                )}
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900 font-display">
                  {confirmAction.type === 'deactivate'
                    ? t('admin.admin_confirm_deactivate_title', 'Deactivate Administrator?')
                    : confirmAction.type === 'reactivate'
                    ? t('admin.admin_confirm_reactivate_title', 'Reactivate Administrator?')
                    : t('admin.admin_confirm_delete_title', 'Remove Administrator?')}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {confirmAction.type === 'deactivate'
                    ? t('admin.admin_confirm_deactivate_msg', {
                        name: confirmAction.admin.name,
                        defaultValue: `Are you sure you want to deactivate ${confirmAction.admin.name}? They will be unable to log in.`,
                      })
                    : confirmAction.type === 'reactivate'
                    ? t('admin.admin_confirm_reactivate_msg', {
                        name: confirmAction.admin.name,
                        defaultValue: `Are you sure you want to reactivate ${confirmAction.admin.name}? They will regain access.`,
                      })
                    : t('admin.admin_confirm_delete_msg', {
                        name: confirmAction.admin.name,
                        defaultValue: `Are you sure you want to permanently remove ${confirmAction.admin.name}? This cannot be undone.`,
                      })}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                disabled={toggleActiveMutation.isPending || deleteMutation.isPending}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                disabled={toggleActiveMutation.isPending || deleteMutation.isPending}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-colors ${
                  confirmAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : confirmAction.type === 'deactivate'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {toggleActiveMutation.isPending || deleteMutation.isPending
                  ? 'Processing...'
                  : confirmAction.type === 'deactivate'
                  ? 'Deactivate'
                  : confirmAction.type === 'reactivate'
                  ? 'Reactivate'
                  : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
