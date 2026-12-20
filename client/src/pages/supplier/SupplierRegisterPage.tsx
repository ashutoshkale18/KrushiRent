import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Tractor, Phone, Lock, User, MapPin, Building, ArrowRight, ShieldCheck } from 'lucide-react';
import { supplierPanelService } from '@/services/supplier-panel.service';
import { otpService } from '@/services/misc.service';
import { locationService } from '@/services/location.service';
import { TurnstileCaptcha } from '@/components/ui/TurnstileCaptcha';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { t as tl } from '@/lib/utils';
import toast from 'react-hot-toast';

export function SupplierRegisterPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const navigate = useNavigate();

  const [supplierName, setSupplierName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [talukaId, setTalukaId] = useState('');
  const [villageId, setVillageId] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpToken, setOtpToken] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');

  // Fetch Satara Talukas
  const { data: talukas = [] } = useQuery({
    queryKey: ['locations', 'talukas'],
    queryFn: locationService.listTalukas,
  });

  // Fetch villages for selected taluka
  const { data: villages = [] } = useQuery({
    queryKey: ['locations', 'villages', talukaId],
    queryFn: () => locationService.listVillagesByTaluka(talukaId),
    enabled: Boolean(talukaId),
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      if (!supplierName.trim()) throw new Error('Please enter business or owner name');
      if (!ownerName.trim()) throw new Error('Please enter contact person name');
      if (!/^[6-9]\d{9}$/.test(phone.trim())) throw new Error('Please enter a valid 10-digit mobile number');
      if (password.length < 6) throw new Error('Password must be at least 6 characters');
      if (!talukaId || !villageId) throw new Error('Please select Taluka and Village');

      return supplierPanelService.register({
        supplierName: supplierName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        password,
        taluka: talukaId,
        village: villageId,
        address: { line1: addressLine.trim() || 'Satara' },
        otpToken: otpToken || undefined,
        captchaToken: captchaToken || undefined,
      });
    },
    onSuccess: (data) => {
      localStorage.setItem('kr_supplier_token', data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem('kr_supplier_refresh_token', data.refreshToken);
      }
      localStorage.setItem('kr_supplier', JSON.stringify(data.supplier));
      toast.success(t('supplier_auth.register_success', { defaultValue: 'Registration successful! Welcome to KrushiRent.' }));
      navigate('/supplier');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Registration failed');
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <div className="inline-flex h-14 w-14 bg-emerald-600 rounded-2xl items-center justify-center text-white shadow-md mx-auto">
          <Tractor size={32} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 font-display">
          {t('supplier_auth.register_title', { defaultValue: 'Register as Equipment Owner' })}
        </h1>
        <p className="text-sm text-gray-600">
          {t('supplier_auth.register_subtitle', { defaultValue: 'Join Satara\'s leading agricultural equipment network' })}
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-3xl sm:px-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              registerMutation.mutate();
            }}
            className="space-y-3.5"
          >
            <div>
              <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                <Building size={13} className="text-emerald-600" />
                {t('supplier.supplier_name', { defaultValue: 'Firm / Business Name' })} *
              </label>
              <input
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="e.g. Kisan Agro Services"
                className="input text-sm py-2"
              />
            </div>

            <div>
              <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                <User size={13} className="text-emerald-600" />
                {t('supplier.owner_name', { defaultValue: 'Owner / Contact Name' })} *
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Dnyaneshwar Jadhav"
                className="input text-sm py-2"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Phone size={13} className="text-emerald-600" />
                  {t('supplier.phone', { defaultValue: 'Mobile' })} *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ''));
                    setOtpToken('');
                    setOtpSent(false);
                  }}
                  placeholder="10-digit number"
                  className="input text-sm py-2 font-bold"
                />
                <div className="mt-1.5 flex items-center gap-1.5">
                  {otpToken ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      <ShieldCheck size={13} /> Mobile Verified
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={otpLoading || !/^[6-9]\d{9}$/.test(phone)}
                        onClick={async () => {
                          try {
                            setOtpLoading(true);
                            const res = await otpService.send(phone, 'supplier_register');
                            setOtpSent(true);
                            toast.success(
                              res.devOtp
                                ? `OTP sent (Dev code: ${res.devOtp})`
                                : 'OTP sent to your mobile number'
                            );
                          } catch (err: any) {
                            toast.error(err?.response?.data?.message || 'Failed to send OTP');
                          } finally {
                            setOtpLoading(false);
                          }
                        }}
                        className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 disabled:opacity-40"
                      >
                        {otpSent ? 'Resend OTP' : 'Send OTP'}
                      </button>
                      {otpSent && (
                        <>
                          <input
                            type="text"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                            placeholder="6-digit OTP"
                            className="w-24 px-2 py-1 text-xs border border-gray-300 rounded-lg font-mono"
                          />
                          <button
                            type="button"
                            disabled={otpLoading || otpCode.length !== 6}
                            onClick={async () => {
                              try {
                                setOtpLoading(true);
                                const res = await otpService.verify(phone, otpCode, 'supplier_register');
                                setOtpToken(res.otpToken);
                                toast.success('Mobile number verified!');
                              } catch (err: any) {
                                toast.error(err?.response?.data?.message || 'Invalid OTP');
                              } finally {
                                setOtpLoading(false);
                              }
                            }}
                            className="text-[11px] font-bold bg-emerald-600 text-white px-2 py-1 rounded-lg disabled:opacity-40"
                          >
                            Verify
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Lock size={13} className="text-emerald-600" />
                  {t('supplier_auth.password', { defaultValue: 'Password' })} *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="input text-sm py-2"
                />
              </div>
            </div>

            {/* Location Selectors */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <MapPin size={12} className="text-emerald-600" />
                  {t('location.taluka', { defaultValue: 'Taluka' })} *
                </label>
                <select
                  required
                  value={talukaId}
                  onChange={(e) => {
                    setTalukaId(e.target.value);
                    setVillageId('');
                  }}
                  className="input text-xs py-2 font-medium"
                >
                  <option value="">-- {t('location.select_taluka', { defaultValue: 'Select Taluka' })} --</option>
                  {talukas.map((tItem: any) => (
                    <option key={tItem._id} value={tItem._id}>
                      {tl(tItem.talukaName, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <MapPin size={12} className="text-emerald-600" />
                  {t('location.village', { defaultValue: 'Village' })} *
                </label>
                <select
                  required
                  disabled={!talukaId}
                  value={villageId}
                  onChange={(e) => setVillageId(e.target.value)}
                  className="input text-xs py-2 font-medium disabled:opacity-50"
                >
                  <option value="">-- {t('location.select_village', { defaultValue: 'Select Village' })} --</option>
                  {villages.map((vItem: any) => (
                    <option key={vItem._id} value={vItem._id}>
                      {tl(vItem.villageName, lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="label text-xs font-bold text-gray-700 mb-1">
                {t('supplier.address_line', { defaultValue: 'Address / Landmark' })}
              </label>
              <input
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="e.g. Near Bus Stand, Main Road"
                className="input text-sm py-2"
              />
            </div>

            <TurnstileCaptcha
              onVerify={(token) => setCaptchaToken(token)}
              onExpire={() => setCaptchaToken('')}
            />

            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="w-full btn-primary bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all text-sm mt-2"
            >
              <span>{registerMutation.isPending ? t('common.submitting', { defaultValue: 'Registering...' }) : t('supplier_auth.create_account', { defaultValue: 'Register Equipment Owner' })}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-500">
              {t('supplier_auth.already_registered', { defaultValue: 'Already registered as owner?' })}{' '}
              <Link to="/supplier/login" className="font-bold text-emerald-700 hover:underline">
                {t('supplier_auth.login_here', { defaultValue: 'Login Here' })}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
