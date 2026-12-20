import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from "react-router-dom";
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Tractor,
  MapPin,
  Phone,
  User,
  FileText,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Send,
} from "lucide-react";
import { requestService } from '@/services/misc.service';
import { locationService } from '@/services/location.service';
import { TurnstileCaptcha } from '@/components/ui/TurnstileCaptcha';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { useUserLocation } from '@/hooks/useUserLocation';
import { t as tl } from '@/lib/utils';
import toast from 'react-hot-toast';

export function RequestEquipmentPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const [searchParams] = useSearchParams();
  const { userLocation } = useUserLocation();

  const prefillQ = searchParams.get('q') || '';
  const prefillTaluka = searchParams.get('taluka') || '';
  const prefillVillage = searchParams.get('village') || '';

  const [equipmentName, setEquipmentName] = useState(prefillQ);
  const [selectedTaluka, setSelectedTaluka] = useState(prefillTaluka);
  const [selectedVillage, setSelectedVillage] = useState(prefillVillage);
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Fetch all Talukas in Satara
  const { data: talukas = [] } = useQuery({
    queryKey: ['locations', 'talukas'],
    queryFn: locationService.listTalukas,
    staleTime: 30 * 60 * 1000,
  });

  // Auto-select taluka from userLocation if available and not preset
  useEffect(() => {
    if (!selectedTaluka && userLocation?.talukaId) {
      setSelectedTaluka(userLocation.talukaId);
    }
    if (!selectedVillage && userLocation?.villageId) {
      setSelectedVillage(userLocation.villageId);
    }
  }, [userLocation, selectedTaluka, selectedVillage]);

  // Fetch villages for the selected taluka
  const { data: villages = [], isLoading: isVillagesLoading } = useQuery({
    queryKey: ['locations', 'villages', selectedTaluka],
    queryFn: () => locationService.listVillagesByTaluka(selectedTaluka),
    enabled: Boolean(selectedTaluka),
    staleTime: 30 * 60 * 1000,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = equipmentName.trim();
      if (!trimmedName) {
        throw new Error(t('forms.required', { defaultValue: 'Required' }));
      }

      if (userPhone && !/^[6-9]\d{9}$/.test(userPhone.trim())) {
        throw new Error(t('forms.invalid_phone', { defaultValue: 'Please enter a valid 10-digit mobile number' }));
      }

      return requestService.create({
        equipmentName: trimmedName,
        taluka: selectedTaluka || undefined,
        village: selectedVillage || undefined,
        userName: userName.trim() || undefined,
        userPhone: userPhone.trim() || undefined,
        description: description.trim() || undefined,
        website: website || undefined,
        captchaToken: captchaToken || undefined,
      });
    },
    onSuccess: () => {
      setIsSubmitted(true);
      toast.success(t('request.success', { defaultValue: 'Request submitted successfully!' }));
    },
    onError: (error: any) => {
      toast.error(error.message || t('errors.general', { defaultValue: 'Something went wrong' }));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate();
  };

  return (
    <div className="page-container py-8 max-w-2xl mx-auto px-4 sm:px-6 pb-20">
      {/* Back button */}
      <div className="mb-6">
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-brand-700 hover:text-brand-800 bg-brand-50 hover:bg-brand-100/80 px-3 py-1.5 rounded-xl transition-all"
        >
          <ArrowLeft size={16} />
          <span>{t('common.back')}</span>
        </Link>
      </div>

      {isSubmitted ? (
        /* ===================================================================
           SUCCESS STATE CARD
           =================================================================== */
        <div className="bg-white rounded-3xl border-2 border-soil-200/90 p-8 sm:p-10 shadow-md text-center space-y-6 animate-in fade-in zoom-in duration-300">
          <div className="h-20 w-20 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 size={44} />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
              {t('request.success_title', { defaultValue: 'यंत्राची विनंती नोंदवली गेली!' })}
            </h1>
            <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
              {t('request.success_desc', {
                defaultValue:
                  'आम्ही सातारा जिल्ह्यातील स्थानिक पुरवठादारांशी संपर्क साधून तुम्हाला हे यंत्र मिळवून देण्याचा प्रयत्न करू.',
              })}
            </p>
          </div>

          <div className="bg-soil-50 border border-soil-200/80 rounded-2xl p-4 text-left text-xs text-soil-900 space-y-1.5 max-w-md mx-auto">
            <div className="flex justify-between">
              <span className="text-gray-500 font-semibold">{t('request.equipment_name')}:</span>
              <strong className="text-gray-900">{equipmentName}</strong>
            </div>
            {selectedTaluka && (
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">{t('location.taluka')}:</span>
                <strong className="text-gray-900">
                  {tl(talukas.find((t) => t._id === selectedTaluka)?.talukaName, lang) ||
                    talukas.find((t) => t._id === selectedTaluka)?.taluka}
                </strong>
              </div>
            )}
            {userPhone && (
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">{t('request.your_phone')}:</span>
                <strong className="text-gray-900">{userPhone}</strong>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setEquipmentName('');
                setDescription('');
              }}
              className="px-5 py-3 rounded-2xl bg-soil-100 hover:bg-soil-200 text-soil-900 font-bold text-sm transition-all"
            >
              + {t('request.request_another', { defaultValue: 'आणखी एका यंत्राची विनंती करा' })}
            </button>
            <Link
              to="/search"
              className="px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-bold text-sm shadow-md transition-all text-center"
            >
              {t('hero.find_nearby')} →
            </Link>
          </div>
        </div>
      ) : (
        /* ===================================================================
           REQUEST EQUIPMENT FORM CARD
           =================================================================== */
        <div className="bg-white rounded-3xl border-2 border-soil-200/90 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="space-y-2 border-b border-gray-100 pb-5">
            <div className="inline-flex items-center gap-1.5 bg-brand-50 border border-brand-200/80 px-3 py-1 rounded-xl text-brand-900 text-xs font-bold">
              <Sparkles size={14} className="text-brand-600" />
              <span>{t('sections.help_banner_badge', { defaultValue: 'शेतकरी मदत' })}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
              {t('request.title', { defaultValue: 'हवे असलेले शेती यंत्र सांगा' })}
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              {t('request.subtitle', {
                defaultValue:
                  'तुम्हाला हवे असलेले यंत्र शोधताना सापडले नाही का? येथे माहिती नोंदवा, आम्ही जवळच्या पुरवठादारांशी संपर्क साधू.',
              })}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Equipment Name (Required) */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <Tractor size={15} className="text-brand-600" />
                <span>{t('request.equipment_name')} *</span>
              </label>
              <input
                type="text"
                required
                value={equipmentName}
                onChange={(e) => setEquipmentName(e.target.value)}
                placeholder={t('request.equipment_name_placeholder', {
                  defaultValue: 'उदा. महिंद्रा ५७५ ट्रॅक्टर, ५ फूट रोटावेटर, ऊस हार्वेस्टर...',
                })}
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 outline-none text-sm font-medium transition-all"
              />
            </div>

            {/* 2. Location: Taluka & Village Selectors */}
            <div className="grid sm:grid-cols-2 gap-4">
              {/* Taluka Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <MapPin size={15} className="text-brand-600" />
                  <span>{t('location.taluka')}</span>
                </label>
                <select
                  value={selectedTaluka}
                  onChange={(e) => {
                    setSelectedTaluka(e.target.value);
                    setSelectedVillage('');
                  }}
                  className="w-full px-3.5 py-3 rounded-2xl border-2 border-gray-200 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 outline-none text-sm font-medium bg-white transition-all"
                >
                  <option value="">{t('location.all_talukas')}</option>
                  {talukas.map((taluka) => (
                    <option key={taluka._id} value={taluka._id}>
                      {tl(taluka.talukaName, lang) || taluka.taluka}
                    </option>
                  ))}
                </select>
              </div>

              {/* Village Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <MapPin size={15} className="text-brand-600" />
                  <span>{t('location.village')}</span>
                </label>
                <select
                  value={selectedVillage}
                  onChange={(e) => setSelectedVillage(e.target.value)}
                  disabled={!selectedTaluka || isVillagesLoading}
                  className="w-full px-3.5 py-3 rounded-2xl border-2 border-gray-200 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 outline-none text-sm font-medium bg-white transition-all disabled:bg-gray-100 disabled:text-gray-400"
                >
                  <option value="">
                    {!selectedTaluka
                      ? t('location.select_taluka_first', { defaultValue: 'आधी तालुका निवडा' })
                      : isVillagesLoading
                      ? t('common.loading')
                      : t('location.select_village')}
                  </option>
                  {villages.map((village) => (
                    <option key={village._id} value={village._id}>
                      {tl(village.villageName, lang) || village.village}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Farmer Name & Phone (Optional) */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <User size={15} className="text-brand-600" />
                  <span>{t('request.your_name')}</span>
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder={t('request.your_name_placeholder', { defaultValue: 'आपले नाव' })}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 outline-none text-sm font-medium transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <Phone size={15} className="text-brand-600" />
                  <span>{t('request.your_phone')}</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="98XXXXXXXX"
                    className="w-full pl-12 pr-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 outline-none text-sm font-medium transition-all"
                  />
                </div>
              </div>
            </div>

            {/* 4. Additional Message / Requirement Notes */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <FileText size={15} className="text-brand-600" />
                <span>{t('request.description')}</span>
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('request.description_placeholder', {
                  defaultValue: 'उदा. ५ एकर शेतीसाठी नांगरणी करायची आहे, पुढील आठवड्यात हवे आहे...',
                })}
                className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 outline-none text-sm font-medium transition-all"
              />
            </div>

            {/* Platform Direct Connect Guarantee */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-950">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">
                {t('request.privacy_notice', {
                  defaultValue:
                    'ही सेवा मोफत आहे. आम्ही पुरवठादाराचा थेट संपर्क क्रमांक तुम्हाला उपलब्ध करून देऊ.',
                })}
              </p>
            </div>

            {/* Hidden honeypot field for bot filtering */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <TurnstileCaptcha
              onVerify={(token) => setCaptchaToken(token)}
              onExpire={() => setCaptchaToken('')}
            />

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitMutation.isPending || !equipmentName.trim()}
              className="w-full py-3.5 px-6 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-black text-sm sm:text-base shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitMutation.isPending ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send size={18} />
                  <span>{t('request.submit', { defaultValue: 'यंत्राची विनंती पाठवा' })}</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
