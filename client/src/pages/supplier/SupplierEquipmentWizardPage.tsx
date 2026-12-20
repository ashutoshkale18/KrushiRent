import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import {
  Tractor,
  Layers,
  FileText,
  IndianRupee,
  CalendarDays,
  Camera,
  Upload,
  Eye,
  Check,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  ArrowLeft,
} from "lucide-react";
import { supplierPanelService } from '@/services/supplier-panel.service';
import { categoryService } from '@/services/category.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { t as tl } from "@/lib/utils";
import { Skeleton } from '@/components/ui/Skeleton';
import toast from 'react-hot-toast';
import type { EquipmentCategory, PricingType, Availability } from "@/types";

// Preset suggestions for quick entry on mobile devices
const COMMON_BRANDS = [
  'Mahindra',
  'John Deere',
  'Sonalika',
  'Swaraj',
  'Massey Ferguson',
  'Kubota',
  'New Holland',
  'Eicher',
  'Farmtrac',
];

const SPEC_PRESETS = [
  { key: 'Horsepower (HP)', defaultUnit: 'HP' },
  { key: 'Drive Type', defaultUnit: '' },
  { key: 'Fuel Type', defaultUnit: '' },
  { key: 'Working Width / Size', defaultUnit: 'ft' },
  { key: 'Driver Included', defaultUnit: '' },
];

const SAMPLE_PHOTO_PRESETS = [
  {
    label: 'Mahindra Tractor',
    url: '/images/equipment/mahindra-tractor.jpg',
  },
  {
    label: 'Swaraj Tractor',
    url: '/images/equipment/swaraj-tractor.jpg',
  },
  {
    label: 'Shaktiman Rotavator',
    url: '/images/equipment/shaktiman-rotavator.jpg',
  },
  {
    label: 'Combine Harvester',
    url: '/images/equipment/kubota-harvester.jpg',
  },
];

const MIN_PHOTO_WIDTH = 400;
const MIN_PHOTO_HEIGHT = 300;

export function SupplierEquipmentWizardPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  // Wizard Step: 1 = Category, 2 = Details, 3 = Pricing, 4 = Availability, 5 = Photos, 6 = Preview
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State
  const [categoryId, setCategoryId] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [brand, setBrand] = useState<string>('');
  const [equipmentModel, setEquipmentModel] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [specs, setSpecs] = useState<{ key: string; value: string; unit?: string }[]>([
    { key: 'Horsepower', value: '45', unit: 'HP' },
  ]);

  const [pricingType, setPricingType] = useState<PricingType>('per_hour');
  const [priceMin, setPriceMin] = useState<string>('800');
  const [priceMax, setPriceMax] = useState<string>('1000');
  const [negotiable, setNegotiable] = useState<boolean>(true);

  const [availability, setAvailability] = useState<Availability>('available');

  const [photos, setPhotos] = useState<string[]>([]);
  const [photoInput, setPhotoInput] = useState<string>('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const photoFileRef = useRef<HTMLInputElement>(null);

  // Fetch Categories
  const { data: categories = [], isLoading: isCategoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
  });

  // Fetch Existing Equipment if Edit Mode
  const { data: existingEquipment, isLoading: isEquipmentLoading } = useQuery({
    queryKey: ['supplier', 'equipment', id],
    queryFn: () => supplierPanelService.getEquipmentById(id!),
    enabled: isEditMode,
  });

  // Pre-fill form when editing
  useEffect(() => {
    if (existingEquipment) {
      const catId =
        typeof existingEquipment.categoryId === 'object' && existingEquipment.categoryId
          ? (existingEquipment.categoryId as any)._id
          : existingEquipment.categoryId;
      if (catId) setCategoryId(String(catId));

      setName(
        tl(existingEquipment.name, lang) ||
          existingEquipment.name?.en ||
          existingEquipment.name?.mr ||
          ''
      );
      setBrand(existingEquipment.brand || '');
      setEquipmentModel(existingEquipment.equipmentModel || '');
      setDescription(
        tl(existingEquipment.description, lang) ||
          existingEquipment.description?.en ||
          existingEquipment.description?.mr ||
          ''
      );

      if (existingEquipment.specifications?.length) {
        setSpecs(
          existingEquipment.specifications.map((s: any) => ({
            key: s.key,
            value: s.value,
            unit: s.unit || '',
          }))
        );
      }

      setPricingType(existingEquipment.pricingType || 'per_hour');
      if (existingEquipment.estimatedPrice?.min !== undefined) {
        setPriceMin(String(existingEquipment.estimatedPrice.min));
      }
      if (existingEquipment.estimatedPrice?.max !== undefined) {
        setPriceMax(String(existingEquipment.estimatedPrice.max));
      }
      setNegotiable(existingEquipment.negotiable !== false);
      setAvailability(existingEquipment.availability || 'available');
      setPhotos(existingEquipment.images || []);
    }
  }, [existingEquipment, lang]);

  // Save / Publish Mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!categoryId) throw new Error('Please select an equipment category');
      if (!name.trim()) throw new Error('Please enter equipment name');

      const trimmedName = name.trim();
      const trimmedDesc = description.trim();

      const payload: any = {
        name: {
          en: trimmedName,
          mr: trimmedName,
          hi: trimmedName,
        },
        categoryId,
        brand: brand.trim() || undefined,
        equipmentModel: equipmentModel.trim() || undefined,
        description: trimmedDesc
          ? {
              en: trimmedDesc,
              mr: trimmedDesc,
              hi: trimmedDesc,
            }
          : undefined,
        specifications: specs.filter((s) => s.key.trim() && s.value.trim()),
        pricingType,
        estimatedPrice: {
          min: priceMin ? Number(priceMin) : undefined,
          max: priceMax ? Number(priceMax) : undefined,
          currency: 'INR',
        },
        negotiable,
        availability,
        images: photos,
        active: true,
      };

      if (isEditMode) {
        return supplierPanelService.updateEquipment(id!, payload);
      }
      return supplierPanelService.createEquipment(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'equipment'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'analytics'] });
      toast.success(
        isEditMode
          ? 'Equipment updated successfully!'
          : 'Equipment listed successfully and is now active!'
      );
      navigate('/supplier/equipment');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to save equipment');
    },
  });

  const handleNextStep = () => {
    if (currentStep === 1 && !categoryId) {
      toast.error('Please select an equipment category');
      return;
    }
    if (currentStep === 2 && !name.trim()) {
      toast.error('Please enter equipment name');
      return;
    }
    setCurrentStep((prev) => Math.min(6, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addSpecRow = () => {
    setSpecs([...specs, { key: '', value: '', unit: '' }]);
  };

  const updateSpecRow = (index: number, field: string, val: string) => {
    const next = [...specs];
    next[index] = { ...next[index], [field]: val };
    setSpecs(next);
  };

  const removeSpecRow = (index: number) => {
    setSpecs(specs.filter((_, i) => i !== index));
  };

  const handleAddPhoto = (url: string) => {
    if (!url.trim()) return;
    if (photos.length >= 5) {
      toast.error('Maximum 5 photos allowed');
      return;
    }
    if (photos.includes(url.trim())) {
      toast.error('Photo already added');
      return;
    }
    setPhotos([...photos, url.trim()]);
    setPhotoInput('');
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handlePhotoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (photos.length >= 5) {
      toast.error('Maximum 5 photos allowed');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPEG, PNG, and WebP photos are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Photo is too large. Maximum file size is 5 MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => reject(new Error('Could not read image dimensions'));
        img.src = objectUrl;
      });

      if (dims.width < MIN_PHOTO_WIDTH || dims.height < MIN_PHOTO_HEIGHT) {
        toast.error(
          `Photo resolution (${dims.width}×${dims.height}px) is too small. Minimum required is ${MIN_PHOTO_WIDTH}×${MIN_PHOTO_HEIGHT}px.`
        );
        return;
      }

      const ratio = dims.width / dims.height;
      if (ratio < 0.5 || ratio > 3.0) {
        toast.error(
          `Photo aspect ratio (${dims.width}×${dims.height}px) is too narrow or wide. Please use a standard 4:3 or 16:9 photo.`
        );
        return;
      }

      setIsUploadingPhoto(true);
      const formData = new FormData();
      formData.append('image', file);
      const res = await apiClient.post('/upload/supplier-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = res.data?.data?.url;
      if (uploadedUrl) {
        setPhotos((prev) => [...prev, uploadedUrl]);
        toast.success(`Photo uploaded (${dims.width}×${dims.height}px)`);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to upload photo');
    } finally {
      URL.revokeObjectURL(objectUrl);
      setIsUploadingPhoto(false);
    }
  };

  const selectedCategory = categories.find((c: EquipmentCategory) => c._id === categoryId);

  const STEPS = [
    { num: 1, title: 'Category', icon: Layers },
    { num: 2, title: 'Details', icon: FileText },
    { num: 3, title: 'Pricing', icon: IndianRupee },
    { num: 4, title: 'Availability', icon: CalendarDays },
    { num: 5, title: 'Photos', icon: Camera },
    { num: 6, title: 'Preview & Publish', icon: Eye },
  ];

  if (isEditMode && isEquipmentLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4 py-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            to="/supplier/equipment"
            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 font-display">
              {isEditMode ? 'Edit Equipment (अवजार संपादित करा)' : 'Add Equipment (नवीन अवजार जोडा)'}
            </h1>
            <p className="text-xs text-gray-500">
              Step {currentStep} of 6: {STEPS[currentStep - 1].title}
            </p>
          </div>
        </div>
      </div>

      {/* Wizard Progress Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-3 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {STEPS.map((s) => {
            const isCompleted = s.num < currentStep;
            const isCurrent = s.num === currentStep;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  // Only allow jumping back or to completed steps
                  if (s.num <= currentStep || (s.num === 2 && categoryId)) {
                    setCurrentStep(s.num);
                  }
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : isCompleted
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <div
                  className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                    isCurrent
                      ? 'bg-white text-emerald-700'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {isCompleted ? <Check size={12} /> : s.num}
                </div>
                <span className="hidden md:inline">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* STEP 1: CATEGORY SELECTION                                  */}
      {/* ============================================================ */}
      {currentStep === 1 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
              <Layers size={18} className="text-emerald-700" />
              1. Choose Category (अवजाराचा प्रकार निवडा)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Select the machinery category that best matches your equipment.
            </p>
          </div>

          {isCategoriesLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Skeleton key={n} className="h-24 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {categories.map((cat: EquipmentCategory) => {
                const isSelected = categoryId === cat._id;
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => setCategoryId(cat._id)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between min-h-[96px] cursor-pointer active:scale-98 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/80 shadow-xs'
                        : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-2xl">{cat.icon || '🚜'}</span>
                      {isSelected && (
                        <div className="h-5 w-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                          <Check size={12} />
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="font-extrabold text-xs sm:text-sm text-gray-900 block leading-tight">
                        {tl(cat.name, lang)}
                      </span>
                      <span className="text-[10px] text-gray-500 block truncate mt-0.5">
                        {tl(cat.name, 'en')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* STEP 2: DETAILS                                              */}
      {/* ============================================================ */}
      {currentStep === 2 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
              <FileText size={18} className="text-emerald-700" />
              2. Equipment Details (अवजाराचे तपशील)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Enter machine model, brand, specifications, and description.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Equipment Name / Title (अवजाराचे नाव) *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mahindra 575 DI Sarpanch Tractor"
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium min-h-[48px]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Brand (कंपनी / ब्रँड)</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Mahindra, John Deere, Sonalika"
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium min-h-[48px]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {COMMON_BRANDS.slice(0, 6).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBrand(b)}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-800 transition-colors"
                  >
                    + {b}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Model / Number (मॉडेल क्रमांक)</label>
              <input
                type="text"
                value={equipmentModel}
                onChange={(e) => setEquipmentModel(e.target.value)}
                placeholder="e.g. 575 DI, 5050D, 744 FE"
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium min-h-[48px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Description (वर्णन व विशेष वैशिष्ट्ये)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Includes heavy 7-feet rotavator and trolley. Well-maintained machine with experienced operator for deep ploughing and sowing."
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-normal"
            />
          </div>

          {/* Specifications */}
          <div className="pt-2 border-t border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-700">Specifications (तांत्रिक वैशिष्ट्ये)</label>
              <button
                type="button"
                onClick={addSpecRow}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <Plus size={14} /> Add Row
              </button>
            </div>

            <div className="space-y-2">
              {specs.map((spec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Feature (e.g. HP)"
                    value={spec.key}
                    onChange={(e) => updateSpecRow(idx, 'key', e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. 50)"
                    value={spec.value}
                    onChange={(e) => updateSpecRow(idx, 'value', e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Unit (HP, ft)"
                    value={spec.unit}
                    onChange={(e) => updateSpecRow(idx, 'unit', e.target.value)}
                    className="w-16 px-2 py-1.5 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                  {specs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSpecRow(idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {SPEC_PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSpecs([...specs, { key: p.key, value: '', unit: p.defaultUnit }])}
                  className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-gray-50 border border-gray-200 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  + {p.key}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* STEP 3: PRICING                                              */}
      {/* ============================================================ */}
      {currentStep === 3 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
              <IndianRupee size={18} className="text-emerald-700" />
              3. Pricing & Rates (भाडे दर पद्धत)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Choose how you charge farmers for this equipment in Satara district.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-2">Rate Billing Type</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { type: 'per_hour', label: 'Hourly (प्रति तास)', icon: '⏱️' },
                { type: 'per_acre', label: 'Per Acre (प्रति एकर)', icon: '🌾' },
                { type: 'per_day', label: 'Daily (प्रति दिवस)', icon: '📅' },
                { type: 'per_trip', label: 'Per Trip (प्रति फेरी)', icon: '🚛' },
                { type: 'negotiable', label: 'Negotiable (चर्चेनुसार)', icon: '🤝' },
                { type: 'contact', label: 'Contact for Rate', icon: '📞' },
              ].map(({ type, label, icon }) => {
                const isSelected = pricingType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPricingType(type as PricingType)}
                    className={`p-3 rounded-2xl border-2 text-left font-bold text-xs transition-all flex items-center gap-2.5 min-h-[52px] cursor-pointer active:scale-98 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-base">{icon}</span>
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100">
            <label className="block text-xs font-bold text-gray-700 mb-2">
              Estimated Price Range (अंदाजे दर ₹ INR)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] text-gray-500 block mb-1">Min Rate (किमान दर ₹)</span>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-gray-400">₹</span>
                  <input
                    type="number"
                    value={priceMin}
                    onChange={(e) => setPriceMin(e.target.value)}
                    placeholder="800"
                    className="w-full pl-7 pr-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono font-bold min-h-[48px]"
                  />
                </div>
              </div>

              <div>
                <span className="text-[11px] text-gray-500 block mb-1">Max Rate (कमाल दर ₹)</span>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-gray-400">₹</span>
                  <input
                    type="number"
                    value={priceMax}
                    onChange={(e) => setPriceMax(e.target.value)}
                    placeholder="1000"
                    className="w-full pl-7 pr-3 py-2 text-sm rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono font-bold min-h-[48px]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2.5 cursor-pointer bg-gray-50 p-3 rounded-2xl border border-gray-200">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
                className="h-4 w-4 text-emerald-600 rounded"
              />
              <span className="text-xs font-bold text-gray-800">
                Rate is Negotiable (दरामध्ये तडजोड शक्य आहे)
              </span>
            </label>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* STEP 4: AVAILABILITY                                         */}
      {/* ============================================================ */}
      {currentStep === 4 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
              <CalendarDays size={18} className="text-emerald-700" />
              4. Availability Status (उपलब्धता स्थिती)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Set whether farmers can book this machine right away.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setAvailability('available')}
              className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer active:scale-98 ${
                availability === 'available'
                  ? 'border-emerald-600 bg-emerald-50/80 shadow-md'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle size={22} />
                </div>
                {availability === 'available' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white uppercase">
                    Active
                  </span>
                )}
              </div>
              <h3 className="font-black text-sm text-gray-900">Available (उपलब्ध)</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Ready for rental. Farmers will see your machine with green "Available" badge and can request it immediately.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setAvailability('busy')}
              className={`p-5 rounded-2xl border-2 text-left transition-all cursor-pointer active:scale-98 ${
                availability === 'busy'
                  ? 'border-amber-600 bg-amber-50/80 shadow-md'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Clock size={22} />
                </div>
                {availability === 'busy' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-600 text-white uppercase">
                    Active
                  </span>
                )}
              </div>
              <h3 className="font-black text-sm text-gray-900">Busy / Booked (सध्या व्यस्त)</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Currently running in field or maintenance. You can toggle this back to available anytime with 1-tap.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* STEP 5: PHOTOS (MAX 5)                                       */}
      {/* ============================================================ */}
      {currentStep === 5 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
                <Camera size={18} className="text-emerald-700" />
                5. Equipment Photos (फोटो - कमाल ५)
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Clear photos increase rental inquiries by up to 3x.
              </p>
            </div>
            <span className="text-xs font-black px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              {photos.length} / 5
            </span>
          </div>

          {/* Upload Photo from Device (with dimension check) */}
          <div className="p-4 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-0.5 text-center sm:text-left">
              <p className="text-xs font-bold text-gray-800">Upload Your Equipment Photo</p>
              <p className="text-[11px] text-gray-500">
                JPEG, PNG, or WebP • Min {MIN_PHOTO_WIDTH}×{MIN_PHOTO_HEIGHT}px • Max 5 MB
              </p>
            </div>
            <input
              ref={photoFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoFileSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => photoFileRef.current?.click()}
              disabled={photos.length >= 5 || isUploadingPhoto}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Upload size={14} />
              {isUploadingPhoto ? 'Checking & Uploading…' : 'Choose Photo'}
            </button>
          </div>

          {/* Photo URL Input */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-gray-700">Add Photo URL</label>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={photoInput}
                onChange={(e) => setPhotoInput(e.target.value)}
                placeholder="https://... photo link (Unsplash or image host)"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-mono min-h-[48px]"
              />
              <button
                type="button"
                onClick={() => handleAddPhoto(photoInput)}
                disabled={photos.length >= 5}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 min-h-[48px] disabled:opacity-50 cursor-pointer"
              >
                + Add
              </button>
            </div>
          </div>

          {/* Preset Photo Suggestions */}
          <div>
            <span className="text-[11px] font-bold text-gray-500 block mb-1.5">
              Quick presets (farmers can tap to add standard equipment image):
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SAMPLE_PHOTO_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleAddPhoto(preset.url)}
                  disabled={photos.length >= 5}
                  className="p-2 rounded-xl border border-gray-200 text-left hover:border-emerald-500 hover:bg-emerald-50 transition-all text-xs disabled:opacity-50 cursor-pointer group"
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="w-full h-16 object-cover rounded-lg mb-1.5"
                  />
                  <span className="font-semibold text-[11px] text-gray-800 block truncate group-hover:text-emerald-800">
                    + {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Photos Grid Preview */}
          {photos.length > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <span className="text-xs font-bold text-gray-700 block mb-2">Uploaded / Selected Photos:</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((url, i) => (
                  <div
                    key={i}
                    className="relative group rounded-2xl overflow-hidden border border-gray-200 aspect-video bg-gray-100"
                  >
                    <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                    {i === 0 && (
                      <span className="absolute left-2 top-2 px-2 py-0.5 bg-black/75 text-white text-[9px] font-black rounded-md">
                        Cover Photo
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(i)}
                      className="absolute right-2 top-2 p-1.5 bg-red-600 text-white rounded-lg opacity-90 hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* STEP 6: PREVIEW & PUBLISH                                    */}
      {/* ============================================================ */}
      {currentStep === 6 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs space-y-6">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
              <Eye size={18} className="text-emerald-700" />
              6. Preview & Publish (पूर्वावलोकन आणि प्रसिद्ध करा)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Review how your equipment will look to farmers across Satara district before publishing.
            </p>
          </div>

          {/* Realistic Card Preview */}
          <div className="max-w-md mx-auto bg-white rounded-3xl border-2 border-emerald-500/80 p-4 shadow-lg space-y-3.5">
            {/* Image Box */}
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-gray-100">
              {photos[0] ? (
                <img src={photos[0]} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                  <Tractor size={36} />
                  <span className="text-xs mt-1">No photo added</span>
                </div>
              )}
              <div className="absolute top-2.5 left-2.5">
                <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-white/95 text-gray-800 shadow-sm">
                  {selectedCategory?.icon} {tl(selectedCategory?.name, lang) || 'Equipment'}
                </span>
              </div>
              <div className="absolute top-2.5 right-2.5">
                <span
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                    availability === 'available'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-amber-500 text-white shadow-xs'
                  }`}
                >
                  {availability === 'available' ? 'Available' : 'Busy'}
                </span>
              </div>
            </div>

            {/* Info */}
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-black text-base text-gray-900 leading-tight">
                  {name || 'Untitled Machine'}
                </h3>
              </div>
              <p className="text-xs text-gray-500 font-medium">
                {brand && `${brand} `}
                {equipmentModel && `• ${equipmentModel}`}
              </p>
            </div>

            {/* Pricing Tag */}
            <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">
                  Rental Rate
                </span>
                <span className="text-sm font-black text-emerald-950 font-mono">
                  {priceMin && priceMax
                    ? `₹${priceMin} - ₹${priceMax}`
                    : priceMin
                    ? `₹${priceMin}`
                    : 'Negotiable'}
                  <span className="text-xs font-medium text-emerald-800 ml-1">
                    / {pricingType.replace('_', ' ')}
                  </span>
                </span>
              </div>
              {negotiable && (
                <span className="text-[10px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-md shadow-2xs">
                  Negotiable
                </span>
              )}
            </div>

            {/* Specs preview */}
            {specs.filter((s) => s.key && s.value).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {specs
                  .filter((s) => s.key && s.value)
                  .map((s, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[10px] font-bold"
                    >
                      {s.key}: {s.value} {s.unit}
                    </span>
                  ))}
              </div>
            )}

            {/* Description preview */}
            {description && (
              <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed pt-1 border-t border-gray-100">
                {description}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* WIZARD NAVIGATION BAR                                        */}
      {/* ============================================================ */}
      <div className="fixed bottom-0 left-0 right-0 md:static z-30 bg-white border-t border-gray-200 md:border-t-0 p-3 sm:p-0 flex items-center justify-between gap-3 shadow-lg md:shadow-none">
        {currentStep > 1 ? (
          <button
            type="button"
            onClick={handlePrevStep}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs sm:text-sm font-bold min-h-[48px] cursor-pointer"
          >
            <ChevronLeft size={16} /> Back
          </button>
        ) : (
          <Link
            to="/supplier/equipment"
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs sm:text-sm font-bold min-h-[48px] inline-flex items-center"
          >
            Cancel
          </Link>
        )}

        {currentStep < 6 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold shadow-md min-h-[48px] cursor-pointer ml-auto"
          >
            Next Step <ChevronRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-black shadow-lg min-h-[48px] cursor-pointer ml-auto active:scale-98"
          >
            <Check size={18} />
            {saveMutation.isPending
              ? 'Publishing...'
              : isEditMode
              ? 'Save Changes (बदल जतन करा)'
              : 'Publish Machine (अवजार प्रसिद्ध करा)'}
          </button>
        )}
      </div>
    </div>
  );
}
