import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from "lucide-react";
import { locationService } from '@/services/location.service';
import { t as tl } from '@/lib/utils';
import type { Supplier } from '@/types';
import toast from 'react-hot-toast';

interface SupplierModalProps {
  isOpen: boolean;
  supplier?: Supplier | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

export function SupplierModal({ isOpen, supplier, onClose, onSave }: SupplierModalProps) {
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    supplierName: '',
    ownerName: '',
    phone: '',
    whatsappNumber: '',
    profileImage: '',
    description: '',
    taluka: '',
    village: '',
    line1: '',
    longitude: 74.0183,
    latitude: 17.6805,
    verificationStatus: 'Pending',
    verified: false,
    active: true,
    languages: ['mr'],
  });

  // Fetch Talukas
  const { data: talukas = [] } = useQuery({
    queryKey: ['talukas'],
    queryFn: locationService.listTalukas,
    staleTime: 15 * 60 * 1000,
  });

  // Fetch Villages when taluka changes
  const { data: villages = [] } = useQuery({
    queryKey: ['villages', formData.taluka],
    queryFn: () => locationService.listVillagesByTaluka(formData.taluka),
    enabled: !!formData.taluka,
  });

  useEffect(() => {
    if (supplier) {
      const talukaId = typeof supplier.taluka === 'object' ? (supplier.taluka as any)?._id : supplier.taluka;
      const villageId = typeof supplier.village === 'object' ? (supplier.village as any)?._id : supplier.village;
      const coords = supplier.location?.coordinates || [74.0183, 17.6805];

      const vStatus = supplier.verificationStatus || (supplier.verified ? 'Verified' : 'Pending');
      setFormData({
        supplierName: supplier.supplierName || '',
        ownerName: supplier.ownerName || '',
        phone: supplier.phone || '',
        whatsappNumber: supplier.whatsappNumber || '',
        profileImage: supplier.profileImage || '',
        description: supplier.description || '',
        taluka: talukaId || '',
        village: villageId || '',
        line1: supplier.address?.line1 || '',
        longitude: coords[0] || 74.0183,
        latitude: coords[1] || 17.6805,
        verificationStatus: vStatus,
        verified: vStatus === 'Verified',
        active: supplier.active !== false,
        languages: supplier.languages || ['mr'],
      });
    } else {
      setFormData({
        supplierName: '',
        ownerName: '',
        phone: '',
        whatsappNumber: '',
        profileImage: '',
        description: '',
        taluka: '',
        village: '',
        line1: '',
        longitude: 74.0183,
        latitude: 17.6805,
        verificationStatus: 'Pending',
        verified: false,
        active: true,
        languages: ['mr'],
      });
    }
  }, [supplier, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplierName || !formData.ownerName || !formData.phone || !formData.taluka || !formData.village) {
      toast.error('Please fill all required fields');
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        supplierName: formData.supplierName.trim(),
        ownerName: formData.ownerName.trim(),
        phone: formData.phone.trim(),
        whatsappNumber: formData.whatsappNumber.trim() || formData.phone.trim(),
        taluka: formData.taluka,
        village: formData.village,
        address: {
          line1: formData.line1.trim() || 'Satara',
        },
        location: {
          type: 'Point',
          coordinates: [Number(formData.longitude), Number(formData.latitude)],
        },
        profileImage: formData.profileImage.trim() || undefined,
        description: formData.description.trim() || undefined,
        verificationStatus: formData.verificationStatus,
        verified: formData.verificationStatus === 'Verified',
        active: formData.active,
        languages: formData.languages,
      };

      await onSave(payload);
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save supplier');
    } finally {
      setLoading(false);
    }
  };

  const toggleLanguage = (code: string) => {
    setFormData((prev) => ({
      ...prev,
      languages: prev.languages.includes(code)
        ? prev.languages.filter((l) => l !== code)
        : [...prev.languages, code],
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl p-6 z-10 space-y-5 border border-gray-100 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {supplier ? 'Edit Supplier' : 'Add New Supplier'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">Satara District Equipment Supplier</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Names */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Supplier / Business Name *</label>
              <input
                required
                type="text"
                value={formData.supplierName}
                onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                className="input"
                placeholder="e.g. Satara Krushi Seva"
              />
            </div>
            <div>
              <label className="label">Owner Name *</label>
              <input
                required
                type="text"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                className="input"
                placeholder="e.g. Dnyaneshwar Patil"
              />
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Phone Number *</label>
              <input
                required
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input"
                placeholder="10-digit mobile number"
              />
            </div>
            <div>
              <label className="label">WhatsApp Number</label>
              <input
                type="tel"
                value={formData.whatsappNumber}
                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                className="input"
                placeholder="Defaults to phone number"
              />
            </div>
          </div>

          {/* Taluka & Village */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Taluka *</label>
              <select
                required
                value={formData.taluka}
                onChange={(e) => {
                  const tk = talukas.find((t) => t._id === e.target.value);
                  const coords = tk?.coordinates?.coordinates || [74.0183, 17.6805];
                  setFormData({
                    ...formData,
                    taluka: e.target.value,
                    village: '',
                    longitude: coords[0] || 74.0183,
                    latitude: coords[1] || 17.6805,
                  });
                }}
                className="input cursor-pointer"
              >
                <option value="">Select Taluka</option>
                {talukas.map((t) => (
                  <option key={t._id} value={t._id}>
                    {tl(t.talukaName, 'en')} ({tl(t.talukaName, 'mr')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Village *</label>
              <select
                required
                value={formData.village}
                onChange={(e) => {
                  const vg = villages.find((v) => v._id === e.target.value);
                  const coords = vg?.coordinates?.coordinates || [formData.longitude, formData.latitude];
                  setFormData({
                    ...formData,
                    village: e.target.value,
                    longitude: coords[0] || formData.longitude,
                    latitude: coords[1] || formData.latitude,
                  });
                }}
                disabled={!formData.taluka}
                className="input cursor-pointer disabled:bg-gray-100"
              >
                <option value="">Select Village</option>
                {villages.map((v) => (
                  <option key={v._id} value={v._id}>
                    {tl(v.villageName, 'en') || v.village} ({tl(v.villageName, 'mr') || v.village})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Street Address */}
          <div>
            <label className="label">Street / Landmark Address</label>
            <input
              type="text"
              value={formData.line1}
              onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
              className="input"
              placeholder="e.g. Near Grampanchayat office, Satara Road"
            />
          </div>

          {/* GPS Coordinates */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Longitude (GeoJSON)</label>
              <input
                type="number"
                step="any"
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) || 0 })}
                className="input font-mono text-xs"
              />
            </div>
            <div>
              <label className="label">Latitude (GeoJSON)</label>
              <input
                type="number"
                step="any"
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) || 0 })}
                className="input font-mono text-xs"
              />
            </div>
          </div>

          {/* Languages Spoken */}
          <div>
            <label className="label">Languages Spoken</label>
            <div className="flex gap-2">
              {[
                { code: 'mr', label: 'मराठी (Marathi)' },
                { code: 'hi', label: 'हिंदी (Hindi)' },
                { code: 'en', label: 'English' },
              ].map(({ code, label }) => {
                const isSelected = formData.languages.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleLanguage(code)}
                    className={`text-xs px-3 py-1.5 rounded-xl border font-bold transition-all ${
                      isSelected
                        ? 'bg-brand-600 text-white border-brand-600 shadow-2xs'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Profile Image & Description */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Profile / Logo Image URL</label>
              <input
                type="url"
                value={formData.profileImage}
                onChange={(e) => setFormData({ ...formData, profileImage: e.target.value })}
                placeholder="https://... logo or profile image link"
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">About / Business Description</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief details about supplier services, equipment inventory, etc."
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Status Select & Active Toggle */}
          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Verification Status</label>
              <select
                value={formData.verificationStatus}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({
                    ...formData,
                    verificationStatus: val,
                    verified: val === 'Verified',
                  });
                }}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-brand-500 bg-white"
              >
                <option value="Pending">⏳ Pending (पडताळणी प्रलंबित)</option>
                <option value="Verified">✓ Verified (विश्वासू पुरवठादार)</option>
                <option value="Suspended">⛔ Suspended (निलंबित)</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2.5 cursor-pointer bg-gray-50 p-2.5 rounded-xl border border-gray-200 w-full h-[38px]">
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="h-4 w-4 text-brand-600 rounded"
                />
                <span className="text-xs font-bold text-gray-800">Active Status (सक्रिय)</span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary px-6 py-2 text-sm font-bold"
            >
              {loading ? 'Saving...' : supplier ? 'Update Supplier' : 'Create Supplier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
