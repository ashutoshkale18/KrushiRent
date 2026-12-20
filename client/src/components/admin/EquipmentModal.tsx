import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Plus, Trash2 } from "lucide-react";
import { categoryService } from '@/services/category.service';
import { supplierService } from '@/services/supplier.service';
import { t as tl } from '@/lib/utils';
import type { Equipment } from '@/types';
import toast from 'react-hot-toast';

interface EquipmentModalProps {
  isOpen: boolean;
  equipment?: Equipment | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

export function EquipmentModal({ isOpen, equipment, onClose, onSave }: EquipmentModalProps) {
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    nameMr: '',
    nameHi: '',
    nameEn: '',
    brand: '',
    modelNumber: '',
    categoryId: '',
    supplierId: '',
    pricingType: 'per_hour',
    priceMin: 800,
    priceMax: 1000,
    currency: 'INR',
    negotiable: true,
    availability: 'available',
    descriptionMr: '',
    descriptionEn: '',
    keywords: '',
    images: '',
    specifications: [{ key: 'HP', value: '45', unit: 'HP' }],
    active: true,
  });

  // Fetch Categories
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
    staleTime: 15 * 60 * 1000,
  });

  // Fetch Suppliers for dropdown
  const { data: supplierResult } = useQuery({
    queryKey: ['admin', 'suppliers', 'all'],
    queryFn: () => supplierService.listAdmin({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const suppliers = supplierResult?.data || [];

  useEffect(() => {
    if (equipment) {
      const catId = typeof equipment.categoryId === 'object' ? (equipment.categoryId as any)?._id : equipment.categoryId;
      const supId = typeof equipment.supplierId === 'object' ? (equipment.supplierId as any)?._id : equipment.supplierId;

      setFormData({
        nameMr: equipment.name?.mr || '',
        nameHi: equipment.name?.hi || '',
        nameEn: equipment.name?.en || '',
        brand: equipment.brand || '',
        modelNumber: equipment.modelNumber || '',
        categoryId: catId || '',
        supplierId: supId || '',
        pricingType: equipment.pricingType || 'per_hour',
        priceMin: equipment.estimatedPrice?.min || 800,
        priceMax: equipment.estimatedPrice?.max || 1000,
        currency: equipment.estimatedPrice?.currency || 'INR',
        negotiable: equipment.negotiable !== false,
        availability: equipment.availability || 'available',
        descriptionMr: equipment.description?.mr || '',
        descriptionEn: equipment.description?.en || '',
        keywords: (equipment.keywords || []).join(', '),
        images: (equipment.images || []).join('\n'),
        specifications: equipment.specifications?.length
          ? equipment.specifications.map((s) => ({ key: s.key, value: s.value, unit: s.unit || '' }))
          : [{ key: 'HP', value: '', unit: '' }],
        active: equipment.active !== false,
      });
    } else {
      setFormData({
        nameMr: '',
        nameHi: '',
        nameEn: '',
        brand: '',
        modelNumber: '',
        categoryId: '',
        supplierId: '',
        pricingType: 'per_hour',
        priceMin: 800,
        priceMax: 1000,
        currency: 'INR',
        negotiable: true,
        availability: 'available',
        descriptionMr: '',
        descriptionEn: '',
        keywords: '',
        images: '',
        specifications: [{ key: 'HP', value: '45', unit: 'HP' }],
        active: true,
      });
    }
  }, [equipment, isOpen]);

  if (!isOpen) return null;

  const handleAddSpec = () => {
    setFormData((prev) => ({
      ...prev,
      specifications: [...prev.specifications, { key: '', value: '', unit: '' }],
    }));
  };

  const handleRemoveSpec = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      specifications: prev.specifications.filter((_, i) => i !== idx),
    }));
  };

  const handleSpecChange = (idx: number, field: string, val: string) => {
    setFormData((prev) => {
      const next = [...prev.specifications];
      (next[idx] as any)[field] = val;
      return { ...prev, specifications: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nameMr || !formData.categoryId || !formData.supplierId) {
      toast.error('Please provide Marathi Name, Category, and Supplier');
      return;
    }

    setLoading(true);
    try {
      const parsedKeywords = formData.keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const parsedImages = formData.images
        .split('\n')
        .map((url) => url.trim())
        .filter(Boolean);

      const validSpecs = formData.specifications.filter((s) => s.key && s.value);

      const payload: any = {
        name: {
          mr: formData.nameMr.trim(),
          hi: formData.nameHi.trim() || formData.nameMr.trim(),
          en: formData.nameEn.trim() || formData.nameMr.trim(),
        },
        brand: formData.brand.trim(),
        modelNumber: formData.modelNumber.trim(),
        categoryId: formData.categoryId,
        supplierId: formData.supplierId,
        pricingType: formData.pricingType,
        estimatedPrice: {
          min: Number(formData.priceMin) || 0,
          max: Number(formData.priceMax) || Number(formData.priceMin) || 0,
          currency: formData.currency,
        },
        negotiable: formData.negotiable,
        availability: formData.availability,
        description: {
          mr: formData.descriptionMr.trim(),
          hi: formData.descriptionMr.trim(),
          en: formData.descriptionEn.trim() || formData.descriptionMr.trim(),
        },
        keywords: parsedKeywords,
        images: parsedImages,
        specifications: validSpecs,
        active: formData.active,
      };

      await onSave(payload);
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save equipment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs" onClick={onClose} />
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl p-6 z-10 space-y-5 border border-gray-100 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {equipment ? 'Edit Equipment' : 'Add New Equipment'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">Agricultural Machinery Catalog</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Multilingual Names */}
          <div className="space-y-2 bg-gray-50 p-4 rounded-xl border border-gray-200">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Equipment Names (Multilingual)</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="label">Marathi Name (मराठी) *</label>
                <input
                  required
                  type="text"
                  value={formData.nameMr}
                  onChange={(e) => setFormData({ ...formData, nameMr: e.target.value })}
                  className="input"
                  placeholder="उदा. महिंद्रा 575 DI ट्रॅक्टर"
                />
              </div>
              <div>
                <label className="label">Hindi Name (हिंदी)</label>
                <input
                  type="text"
                  value={formData.nameHi}
                  onChange={(e) => setFormData({ ...formData, nameHi: e.target.value })}
                  className="input"
                  placeholder="महिंद्रा 575 DI ट्रैक्टर"
                />
              </div>
              <div>
                <label className="label">English Name</label>
                <input
                  type="text"
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  className="input"
                  placeholder="Mahindra 575 DI Tractor"
                />
              </div>
            </div>
          </div>

          {/* Category & Supplier */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Category *</label>
              <select
                required
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="input cursor-pointer"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {tl(c.name, 'en')} ({tl(c.name, 'mr')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Supplier *</label>
              <select
                required
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                className="input cursor-pointer"
              >
                <option value="">Select Supplier</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.supplierName} ({s.ownerName} - {s.phone})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Brand & Model */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Brand / Manufacturer</label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="input"
                placeholder="e.g. Mahindra, Swaraj, Shaktiman"
              />
            </div>
            <div>
              <label className="label">Model Number</label>
              <input
                type="text"
                value={formData.modelNumber}
                onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
                className="input"
                placeholder="e.g. 575 DI, 744 FE"
              />
            </div>
          </div>

          {/* Pricing & Availability */}
          <div className="bg-soil-50/60 p-4 rounded-xl border border-soil-200 space-y-3">
            <h3 className="text-xs font-bold text-soil-900 uppercase tracking-wider">Pricing & Availability</h3>
            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label className="label">Pricing Type</label>
                <select
                  value={formData.pricingType}
                  onChange={(e) => setFormData({ ...formData, pricingType: e.target.value })}
                  className="input cursor-pointer text-xs"
                >
                  <option value="per_hour">Per Hour (प्रति तास)</option>
                  <option value="per_acre">Per Acre (प्रति एकर)</option>
                  <option value="per_day">Per Day (प्रति दिवस)</option>
                  <option value="per_trip">Per Trip (प्रति ट्रिप)</option>
                  <option value="negotiable">Negotiable (वाटाघाटी)</option>
                  <option value="contact">Contact Supplier</option>
                </select>
              </div>

              <div>
                <label className="label">Min Price (₹)</label>
                <input
                  type="number"
                  value={formData.priceMin}
                  onChange={(e) => setFormData({ ...formData, priceMin: parseInt(e.target.value, 10) || 0 })}
                  className="input text-xs font-bold"
                />
              </div>

              <div>
                <label className="label">Max Price (₹)</label>
                <input
                  type="number"
                  value={formData.priceMax}
                  onChange={(e) => setFormData({ ...formData, priceMax: parseInt(e.target.value, 10) || 0 })}
                  className="input text-xs font-bold"
                />
              </div>

              <div>
                <label className="label">Availability Status</label>
                <select
                  value={formData.availability}
                  onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                  className="input cursor-pointer text-xs font-bold"
                >
                  <option value="available">Available (उपलब्ध)</option>
                  <option value="busy">Busy (व्यस्त)</option>
                  <option value="seasonal">Seasonal (हंगामी)</option>
                  <option value="maintenance">Maintenance (दुरुस्तीत)</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={formData.negotiable}
                onChange={(e) => setFormData({ ...formData, negotiable: e.target.checked })}
                className="h-4 w-4 text-brand-600 rounded"
              />
              <span className="text-xs font-semibold text-soil-950">Rates Negotiable with Farmer directly (वाटाघाटी योग्य)</span>
            </label>
          </div>

          {/* Description */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Marathi Description</label>
              <textarea
                rows={3}
                value={formData.descriptionMr}
                onChange={(e) => setFormData({ ...formData, descriptionMr: e.target.value })}
                className="input text-xs"
                placeholder="उपकरणाचे वर्णन आणि कामाचे स्वरूप..."
              />
            </div>
            <div>
              <label className="label">English Description</label>
              <textarea
                rows={3}
                value={formData.descriptionEn}
                onChange={(e) => setFormData({ ...formData, descriptionEn: e.target.value })}
                className="input text-xs"
                placeholder="Equipment features, condition, operator availability..."
              />
            </div>
          </div>

          {/* Specifications Builder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="label mb-0">Technical Specifications</label>
              <button
                type="button"
                onClick={handleAddSpec}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-800"
              >
                <Plus size={14} /> Add Spec
              </button>
            </div>
            <div className="space-y-2">
              {formData.specifications.map((spec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Key (e.g. HP, Width)"
                    value={spec.key}
                    onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                    className="input text-xs flex-1"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. 45, 6)"
                    value={spec.value}
                    onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                    className="input text-xs flex-1"
                  />
                  <input
                    type="text"
                    placeholder="Unit (e.g. HP, feet)"
                    value={spec.unit || ''}
                    onChange={(e) => handleSpecChange(idx, 'unit', e.target.value)}
                    className="input text-xs w-24"
                  />
                  {formData.specifications.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSpec(idx)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Keywords & Image URLs */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Search Keywords (Comma separated)</label>
              <input
                type="text"
                value={formData.keywords}
                onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                className="input text-xs"
                placeholder="ट्रॅक्टर, tractor, mahindra, 45hp"
              />
            </div>
            <div>
              <label className="label">Image URLs (One per line)</label>
              <textarea
                rows={2}
                value={formData.images}
                onChange={(e) => setFormData({ ...formData, images: e.target.value })}
                className="input text-xs"
                placeholder="https://images.unsplash.com/..."
              />
            </div>
          </div>

          {/* Status */}
          <div className="pt-2 border-t border-gray-100">
            <label className="flex items-center gap-2.5 cursor-pointer bg-gray-50 p-3 rounded-xl border border-gray-200">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="h-4 w-4 text-brand-600 rounded"
              />
              <span className="text-xs font-bold text-gray-800">Active Listing (सार्वजनिक शोधात उपलब्ध)</span>
            </label>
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
              {loading ? 'Saving...' : equipment ? 'Update Equipment' : 'Create Equipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
