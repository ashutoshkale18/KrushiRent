import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  Building2,
  Phone,
  MapPin,
  Save,
  ExternalLink,
  Camera,
  Compass,
} from "lucide-react";
import { supplierPanelService } from '@/services/supplier-panel.service';
import { locationService } from '@/services/location.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { t as tl } from '@/lib/utils';
import { Skeleton } from '@/components/ui/Skeleton';
import toast from 'react-hot-toast';

export function SupplierProfilePage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const { data: supplier, isLoading } = useQuery({
    queryKey: ['supplier', 'profile'],
    queryFn: supplierPanelService.getProfile,
  });

  // State for form fields
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [description, setDescription] = useState('');
  const [talukaId, setTalukaId] = useState('');
  const [villageId, setVillageId] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [languages, setLanguages] = useState<string[]>(['mr']);
  const [longitude, setLongitude] = useState<number>(74.0183);
  const [latitude, setLatitude] = useState<number>(17.6805);

  // Talukas query
  const { data: talukas = [] } = useQuery({
    queryKey: ['locations', 'talukas'],
    queryFn: locationService.listTalukas,
  });

  // Villages query
  const { data: villages = [] } = useQuery({
    queryKey: ['locations', 'villages', talukaId],
    queryFn: () => locationService.listVillagesByTaluka(talukaId),
    enabled: Boolean(talukaId),
  });

  // Populate state when supplier data is loaded
  useEffect(() => {
    if (supplier) {
      setBusinessName(supplier.supplierName || '');
      setOwnerName(supplier.ownerName || '');
      setPhone(supplier.phone || '');
      setWhatsappNumber(supplier.whatsappNumber || '');
      setProfileImage(supplier.profileImage || '');
      setDescription(supplier.description || '');
      setAddressLine(supplier.address?.line1 || '');
      setLanguages(supplier.languages?.length ? supplier.languages : ['mr']);

      const tId = typeof supplier.taluka === 'object' && supplier.taluka ? (supplier.taluka as any)._id : supplier.taluka;
      const vId = typeof supplier.village === 'object' && supplier.village ? (supplier.village as any)._id : supplier.village;
      if (tId) setTalukaId(String(tId));
      if (vId) setVillageId(String(vId));

      if (supplier.location?.coordinates?.length === 2) {
        setLongitude(supplier.location.coordinates[0]);
        setLatitude(supplier.location.coordinates[1]);
      }
    }
  }, [supplier]);

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      if (!businessName.trim()) throw new Error(t('supplier_profile.business_name') + ' is required');
      if (!ownerName.trim()) throw new Error(t('supplier_profile.owner_name') + ' is required');
      if (!/^[6-9]\d{9}$/.test(phone.trim())) throw new Error(t('supplier_profile.phone') + ' must be a valid 10-digit number');

      const payload: any = {
        supplierName: businessName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        whatsappNumber: whatsappNumber.trim() || undefined,
        profileImage: profileImage.trim() || undefined,
        description: description.trim() || undefined,
        address: { line1: addressLine.trim() || 'Satara' },
        taluka: talukaId || undefined,
        village: villageId || undefined,
        languages: languages,
        location: {
          type: 'Point',
          coordinates: [Number(longitude) || 74.0183, Number(latitude) || 17.6805],
        },
      };

      return supplierPanelService.updateProfile(payload);
    },
    onSuccess: (updated) => {
      toast.success(t('supplier_profile.saved_success', { defaultValue: 'Profile updated successfully' }));
      queryClient.invalidateQueries({ queryKey: ['supplier', 'profile'] });

      // Update localStorage cached profile so header/sidebar reflects new names
      try {
        const cached = JSON.parse(localStorage.getItem('kr_supplier') || '{}');
        const nextCached = {
          ...cached,
          supplierName: updated.supplierName,
          ownerName: updated.ownerName,
          phone: updated.phone,
          whatsappNumber: updated.whatsappNumber,
          profileImage: updated.profileImage,
          description: updated.description,
        };
        localStorage.setItem('kr_supplier', JSON.stringify(nextCached));
      } catch {
        // Ignore JSON error
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update profile');
    },
  });

  const handleGetCurrentGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        toast.success('Updated GPS location successfully');
      },
      () => {
        toast.error('Unable to retrieve GPS location');
      }
    );
  };

  const toggleLanguage = (code: string) => {
    if (languages.includes(code)) {
      if (languages.length > 1) {
        setLanguages(languages.filter((l) => l !== code));
      }
    } else {
      setLanguages([...languages, code]);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  const status = supplier?.verificationStatus || (supplier?.verified ? 'Verified' : 'Pending');
  const isVerified = status === 'Verified' || supplier?.verified === true;
  const isSuspended = status === 'Suspended';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 font-display">
            {t('supplier_profile.title', { defaultValue: 'Supplier Profile' })}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {t('supplier_profile.subtitle', {
              defaultValue: 'Manage your business details, contacts, and verification',
            })}
          </p>
        </div>

        {supplier?._id && (
          <Link
            to={`/supplier/${supplier._id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors w-fit"
          >
            <ExternalLink size={14} />
            {t('supplier_profile.public_preview', { defaultValue: 'View Public Profile' })}
          </Link>
        )}
      </div>

      {/* Verification Status Banner */}
      {isVerified ? (
        <div className="rounded-2xl p-5 bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md flex items-start sm:items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-700/80 flex items-center justify-center shrink-0 border border-emerald-500/30">
            <ShieldCheck size={28} className="text-emerald-300" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-black text-base tracking-wide">
                {t('supplier_profile.verified', { defaultValue: 'Verified KrushiRent Partner' })}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-400 text-emerald-950 uppercase">
                Active Badge
              </span>
            </div>
            <p className="text-xs text-emerald-100 mt-1 leading-relaxed">
              {t('supplier_profile.verified_notice', {
                defaultValue:
                  'Your business is a verified KrushiRent partner. The prominent Verified badge is active and shown to all farmers across Satara.',
              })}
            </p>
          </div>
        </div>
      ) : isSuspended ? (
        <div className="rounded-2xl p-5 bg-gradient-to-r from-rose-900 to-rose-800 text-white shadow-md flex items-start sm:items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-rose-700/80 flex items-center justify-center shrink-0 border border-rose-500/30">
            <AlertTriangle size={28} className="text-rose-200" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-black text-base tracking-wide">
                {t('supplier_profile.suspended', { defaultValue: 'Account Suspended' })}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-300 text-rose-950 uppercase">
                Suspended
              </span>
            </div>
            <p className="text-xs text-rose-100 mt-1 leading-relaxed">
              {t('supplier_profile.suspended_notice', {
                defaultValue:
                  'Your supplier account has been suspended by administration. Your equipment is hidden from public search. Please contact support.',
              })}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl p-5 bg-gradient-to-r from-amber-900 to-amber-800 text-white shadow-md flex items-start sm:items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-700/80 flex items-center justify-center shrink-0 border border-amber-500/30">
            <Clock size={28} className="text-amber-200" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-black text-base tracking-wide">
                {t('supplier_profile.pending', { defaultValue: 'Verification Pending' })}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-amber-950 uppercase">
                Pending Review
              </span>
            </div>
            <p className="text-xs text-amber-100 mt-1 leading-relaxed">
              {t('supplier_profile.pending_notice', {
                defaultValue:
                  'Your profile is pending admin verification. You can still list equipment, but the prominent Verified badge will appear once approved by the admin.',
              })}
            </p>
          </div>
        </div>
      )}

      {/* Main Profile Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateProfileMutation.mutate();
        }}
        className="space-y-6"
      >
        {/* Section 1: Business Identity */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <Building2 size={18} className="text-emerald-700" />
            <h2 className="font-extrabold text-sm sm:text-base text-gray-900">
              Business & Personal Information
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                {t('supplier_profile.business_name', { defaultValue: 'Business / Supplier Name' })} *
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Kisan Agro Services"
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                {t('supplier_profile.owner_name', { defaultValue: 'Owner / Contact Person Name' })} *
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Ramesh Patil"
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              {t('supplier_profile.profile_image', { defaultValue: 'Profile / Logo Image URL' })}
            </label>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gray-100 border border-gray-200 shrink-0 overflow-hidden flex items-center justify-center">
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Logo"
                    className="h-full w-full object-cover"
                    onError={(e) => ((e.target as any).style.display = 'none')}
                  />
                ) : (
                  <Camera size={20} className="text-gray-400" />
                )}
              </div>
              <input
                type="url"
                value={profileImage}
                onChange={(e) => setProfileImage(e.target.value)}
                placeholder="https://images.unsplash.com/... or image link"
                className="flex-1 px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              {t('supplier_profile.description', { defaultValue: 'About Your Business' })}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('supplier_profile.description_placeholder', {
                defaultValue:
                  'Describe your equipment types, farming services offered, operator availability, and service coverage...',
              })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Section 2: Contact & Languages */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <Phone size={18} className="text-emerald-700" />
            <h2 className="font-extrabold text-sm sm:text-base text-gray-900">
              Contact & Communication
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                {t('supplier_profile.phone', { defaultValue: 'Mobile Number' })} *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-gray-500 font-mono">+91</span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full pl-11 pr-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                {t('supplier_profile.whatsapp', { defaultValue: 'WhatsApp Number' })}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-gray-500 font-mono">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full pl-11 pr-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono font-bold"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-2">
              {t('supplier_profile.languages', { defaultValue: 'Languages Spoken' })}
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { code: 'mr', label: 'मराठी (Marathi)' },
                { code: 'hi', label: 'हिंदी (Hindi)' },
                { code: 'en', label: 'English' },
              ].map(({ code, label }) => {
                const checked = languages.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleLanguage(code)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      checked
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {checked && '✓ '}
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 3: Location (Satara District) */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <MapPin size={18} className="text-emerald-700" />
            <h2 className="font-extrabold text-sm sm:text-base text-gray-900">
              Location & Village (Satara District)
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                {t('supplier_profile.taluka', { defaultValue: 'Taluka' })}
              </label>
              <select
                value={talukaId}
                onChange={(e) => {
                  setTalukaId(e.target.value);
                  setVillageId('');
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
              >
                <option value="">Select Taluka</option>
                {talukas.map((tItem: any) => (
                  <option key={tItem._id} value={tItem._id}>
                    {tl(tItem.talukaName, lang)} ({tl(tItem.talukaName, 'en')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                {t('supplier_profile.village', { defaultValue: 'Village' })}
              </label>
              <select
                value={villageId}
                disabled={!talukaId}
                onChange={(e) => setVillageId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-white font-medium disabled:bg-gray-100 disabled:text-gray-400"
              >
                <option value="">{talukaId ? 'Select Village' : 'First select taluka'}</option>
                {villages.map((vItem: any) => (
                  <option key={vItem._id} value={vItem._id}>
                    {tl(vItem.villageName, lang)} ({tl(vItem.villageName, 'en')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">Address / Landmark</label>
            <input
              type="text"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="e.g. Near Satara APMC Market, Post Karad"
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium"
            />
          </div>

          {/* Coordinates */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-gray-700">GPS Coordinates [Longitude, Latitude]</label>
              <button
                type="button"
                onClick={handleGetCurrentGps}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                <Compass size={13} />
                Detect My GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] text-gray-500 block mb-0.5">Longitude (रेखांश)</span>
                <input
                  type="number"
                  step="0.0001"
                  value={longitude}
                  onChange={(e) => setLongitude(parseFloat(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
              <div>
                <span className="text-[10px] text-gray-500 block mb-0.5">Latitude (अक्षांश)</span>
                <input
                  type="number"
                  step="0.0001"
                  value={latitude}
                  onChange={(e) => setLatitude(parseFloat(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={updateProfileMutation.isPending}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 shadow-md transition-all active:scale-98 cursor-pointer"
          >
            <Save size={16} />
            {updateProfileMutation.isPending
              ? 'Saving...'
              : t('supplier_profile.save_changes', { defaultValue: 'Save Profile' })}
          </button>
        </div>
      </form>
    </div>
  );
}
