import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { Tractor, Phone, Lock, ArrowRight } from 'lucide-react';
import { supplierPanelService } from '@/services/supplier-panel.service';
import toast from 'react-hot-toast';

export function SupplierLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const loginMutation = useMutation({
    mutationFn: async () => {
      if (!/^[6-9]\d{9}$/.test(phone.trim())) {
        throw new Error('Please enter a valid 10-digit mobile number');
      }
      if (!password || password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }
      return supplierPanelService.login(phone.trim(), password);
    },
    onSuccess: (data) => {
      localStorage.setItem('kr_supplier_token', data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem('kr_supplier_refresh_token', data.refreshToken);
      }
      localStorage.setItem('kr_supplier', JSON.stringify(data.supplier));
      toast.success(t('supplier_auth.login_success', { defaultValue: 'Welcome to your Supplier Dashboard!' }));
      navigate('/supplier');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Login failed');
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <div className="inline-flex h-14 w-14 bg-emerald-600 rounded-2xl items-center justify-center text-white shadow-md mx-auto">
          <Tractor size={32} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 font-display">
          {t('supplier_auth.login_title', { defaultValue: 'Equipment Owner Portal' })}
        </h1>
        <p className="text-sm text-gray-600">
          {t('supplier_auth.login_subtitle', {
            defaultValue: 'Manage machinery, review booking requests & track your farm equipment income',
          })}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-3xl sm:px-10">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loginMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                <Phone size={13} className="text-emerald-600" />
                {t('supplier_auth.mobile_number', { defaultValue: 'Registered Mobile Number' })}
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="input text-base py-2.5 font-bold"
              />
            </div>

            <div>
              <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                <Lock size={13} className="text-emerald-600" />
                {t('supplier_auth.password', { defaultValue: 'Password' })}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input text-base py-2.5"
              />
            </div>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full btn-primary bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all text-base mt-2"
            >
              <span>{loginMutation.isPending ? t('common.loading', { defaultValue: 'Signing in...' }) : t('supplier_auth.sign_in', { defaultValue: 'Login to Portal' })}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-gray-100 text-center space-y-3">
            <p className="text-xs text-gray-500">
              {t('supplier_auth.new_owner', { defaultValue: 'Want to list your farm equipment on KrushiRent?' })}{' '}
              <Link to="/supplier/register" className="font-bold text-emerald-700 hover:underline">
                {t('supplier_auth.register_now', { defaultValue: 'Register as Owner' })}
              </Link>
            </p>
            <Link to="/" className="inline-block text-xs font-semibold text-gray-400 hover:text-gray-600">
              ← {t('supplier_auth.back_to_farmers', { defaultValue: 'Back to Farmers Discovery' })}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
