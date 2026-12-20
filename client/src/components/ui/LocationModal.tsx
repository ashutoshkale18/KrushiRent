import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Locate, X, Check, ChevronRight, Building2, Trees } from 'lucide-react';
import { locationService } from '@/services/location.service';
import { useUserLocation, type UserLocation } from '@/hooks/useUserLocation';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { t as tl } from '@/lib/utils';
import toast from 'react-hot-toast';

export function LocationModal() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const { isLocationModalOpen, closeLocationPicker, userLocation, setUserLocation } =
    useUserLocation();

  const [selectedTalukaId, setSelectedTalukaId] = useState<string>(
    userLocation?.talukaId || ''
  );
  const [selectedVillageId, setSelectedVillageId] = useState<string>(
    userLocation?.villageId || ''
  );
  const [isGpsLoading, setIsGpsLoading] = useState(false);

  const { data: talukas = [] } = useQuery({
    queryKey: ['talukas'],
    queryFn: locationService.listTalukas,
    staleTime: 15 * 60 * 1000,
  });

  const { data: villages = [], isLoading: isVillagesLoading } = useQuery({
    queryKey: ['villages', selectedTalukaId],
    queryFn: () => locationService.listVillagesByTaluka(selectedTalukaId),
    enabled: !!selectedTalukaId,
    staleTime: 15 * 60 * 1000,
  });

  if (!isLocationModalOpen) return null;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error(t('errors.general'));
      return;
    }
    setIsGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const newLoc: UserLocation = {
          label: `${t('location.gps_detected_label')} (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
          lat,
          lng,
          isGps: true,
        };
        setUserLocation(newLoc);
        setIsGpsLoading(false);
        closeLocationPicker();
        toast.success(t('location.detected'), { icon: '📍' });
      },
      () => {
        setIsGpsLoading(false);
        toast.error(t('errors.general'));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSelectVillage = (village: any) => {
    const taluka = talukas.find((tk) => tk._id === selectedTalukaId);
    const talukaName = taluka ? tl(taluka.talukaName, lang) : '';
    const villageName = tl(village.villageName, lang) || village.village;
    const [lng, lat] = village.coordinates?.coordinates || [74.0183, 17.6805];

    setUserLocation({
      label: `${villageName}, ${talukaName}`,
      lat, lng,
      talukaId: selectedTalukaId,
      villageId: village._id,
      isGps: false,
    });
    closeLocationPicker();
    toast.success(t('location.village_selected_toast', { name: villageName }), { icon: '📍' });
  };

  const handleSelectTalukaOnly = () => {
    const taluka = talukas.find((tk) => tk._id === selectedTalukaId);
    if (!taluka) return;
    const talukaName = tl(taluka.talukaName, lang);
    const [lng, lat] = taluka.coordinates?.coordinates || [74.0183, 17.6805];

    setUserLocation({
      label: `${talukaName} (${t('location.all_talukas')})`,
      lat, lng,
      talukaId: selectedTalukaId,
      isGps: false,
    });
    closeLocationPicker();
    toast.success(t('location.village_selected_toast', { name: talukaName }), { icon: '📍' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={closeLocationPicker} />

      <div className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl z-10 max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-brand-50/50">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-xs">
              <MapPin size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-lg leading-tight">{t('location.select_location')}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{t('location.satara_district')}</p>
            </div>
          </div>
          <button onClick={closeLocationPicker} className="p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* GPS */}
          <button onClick={handleUseGps} disabled={isGpsLoading}
            className="w-full flex items-center justify-between p-3.5 rounded-xl border-2 border-brand-200 bg-brand-50 hover:bg-brand-100/80 active:scale-[0.99] transition-all text-left group">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm">
                <Locate size={20} className={isGpsLoading ? 'animate-spin' : 'group-hover:scale-110 transition-transform'} />
              </div>
              <div>
                <p className="font-bold text-brand-900 text-sm">
                  {isGpsLoading ? t('location.detecting') : t('location.use_gps')}
                </p>
                <p className="text-xs text-brand-700">{t('location.one_click_nearby')}</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-brand-600" />
          </button>

          <div className="relative flex items-center justify-center my-2">
            <div className="border-t border-gray-200 w-full" />
            <span className="bg-white px-3 text-xs text-gray-400 font-medium absolute uppercase tracking-wider">
              {t('location.or_choose_village')}
            </span>
          </div>

          {/* Talukas */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Building2 size={14} className="text-brand-600" />
              {t('location.step1_taluka_label')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {talukas.map((taluka) => {
                const isSelected = selectedTalukaId === taluka._id;
                return (
                  <button key={taluka._id} type="button"
                    onClick={() => { setSelectedTalukaId(taluka._id); setSelectedVillageId(''); }}
                    className={`px-3 py-2.5 rounded-xl text-sm font-medium text-center border transition-all ${
                      isSelected ? 'bg-brand-600 text-white border-brand-600 shadow-sm font-semibold' : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-gray-300'
                    }`}>
                    {tl(taluka.talukaName, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Villages */}
          {selectedTalukaId && (
            <div className="animate-in fade-in duration-200 pt-2">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Trees size={14} className="text-brand-600" />
                  {t('location.step2_village_label')}
                </label>
                <button type="button" onClick={handleSelectTalukaOnly} className="text-xs text-brand-700 hover:underline font-medium">
                  {t('location.select_entire_taluka')}
                </button>
              </div>

              {isVillagesLoading ? (
                <div className="text-center py-6 text-sm text-gray-400">{t('common.loading')}</div>
              ) : villages.length === 0 ? (
                <div className="text-center py-4 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-500">
                  {t('location.no_villages_found')}
                  <button onClick={handleSelectTalukaOnly} className="block mx-auto mt-2 text-brand-700 font-semibold underline">
                    {t('location.select_taluka_action')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {villages.map((village) => {
                    const villageDisplayName = tl(village.villageName, lang) || village.village;
                    const isSelected = selectedVillageId === village._id;
                    return (
                      <button key={village._id} type="button" onClick={() => handleSelectVillage(village)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium border text-left transition-all ${
                          isSelected ? 'bg-brand-50 border-brand-500 text-brand-900 font-semibold' : 'bg-white border-gray-200 text-gray-700 hover:border-brand-300 hover:bg-gray-50'
                        }`}>
                        <span className="truncate">{villageDisplayName}</span>
                        {isSelected && <Check size={14} className="text-brand-600 shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 px-5">
          <span>
            {userLocation
              ? t('location.currently_selected', { label: userLocation.label })
              : t('location.no_location_selected')}
          </span>
          <button type="button" onClick={closeLocationPicker} className="text-gray-600 hover:text-gray-900 font-medium py-1 px-2">
            {t('buttons.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
