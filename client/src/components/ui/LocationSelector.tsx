import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Locate } from "lucide-react";
import { locationService } from '@/services/location.service';
import type { Language } from '@/types';
import { t as tl } from '@/lib/utils';

interface LocationSelectorProps {
  onSelect: (coords: { lat: number; lng: number } | null, label: string) => void;
  language?: Language;
  className?: string;
}

export function LocationSelector({ onSelect, language = 'mr', className }: LocationSelectorProps) {
  const { t } = useTranslation();
  const [selectedTalukaId, setSelectedTalukaId] = useState('');
  const [locating, setLocating] = useState(false);
  const [gpsLabel, setGpsLabel] = useState('');

  const { data: talukas = [] } = useQuery({
    queryKey: ['talukas'],
    queryFn: locationService.listTalukas,
    staleTime: 10 * 60 * 1000,
  });

  const { data: villages = [] } = useQuery({
    queryKey: ['villages', selectedTalukaId],
    queryFn: () => locationService.listVillagesByTaluka(selectedTalukaId),
    enabled: !!selectedTalukaId,
  });

  const useGPS = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const label = `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        setGpsLabel(label);
        onSelect({ lat, lng }, label);
        setLocating(false);
      },
      () => setLocating(false)
    );
  };

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        {/* GPS button */}
        <button
          type="button"
          onClick={useGPS}
          disabled={locating}
          className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-700 transition-colors disabled:opacity-50"
        >
          <Locate size={15} className={locating ? 'animate-spin' : ''} />
          {locating ? t('location.detecting') : gpsLabel || t('location.use_gps')}
        </button>

        {/* Taluka select */}
        <div className="relative">
          <select
            value={selectedTalukaId}
            onChange={(e) => {
              setSelectedTalukaId(e.target.value);
              // When taluka changes, clear GPS
              const taluka = talukas.find((t) => t._id === e.target.value);
              if (taluka) {
                const [lng, lat] = taluka.coordinates.coordinates;
                onSelect({ lat, lng }, tl(taluka.talukaName, language));
              }
            }}
            className="appearance-none text-sm px-3 py-2 pr-8 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-gray-700 cursor-pointer min-w-[140px]"
          >
            <option value="">{t('location.select_taluka')}</option>
            {talukas.map((taluka) => (
              <option key={taluka._id} value={taluka._id}>
                {tl(taluka.talukaName, language)}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        {/* Village select */}
        {selectedTalukaId && villages.length > 0 && (
          <div className="relative">
            <select
              onChange={(e) => {
                const village = villages.find((v) => v._id === e.target.value);
                if (village) {
                  const [lng, lat] = village.coordinates.coordinates;
                  onSelect({ lat, lng }, tl(village.villageName, language) || village.village || '');
                }
              }}
              className="appearance-none text-sm px-3 py-2 pr-8 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 text-gray-700 cursor-pointer min-w-[140px]"
            >
              <option value="">{t('location.select_village')}</option>
              {villages.map((village) => (
                <option key={village._id} value={village._id}>
                  {tl(village.villageName, language) || village.village}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        )}
      </div>
    </div>
  );
}
