const CATEGORY_DEFAULT_IMAGES: Record<string, string> = {
  tractors: '/images/equipment/mahindra-tractor.jpg',
  rotavators: '/images/equipment/shaktiman-rotavator.jpg',
  harvesters: '/images/equipment/kubota-harvester.jpg',
  'power-tillers': '/images/equipment/vst-power-tiller.jpg',
  'seed-drills': '/images/equipment/seed-drill.jpg',
  sprayers: '/images/equipment/boom-sprayer.jpg',
};

/**
 * Resolves a default equipment image path based on machine name keywords
 * first, then category slug/name. Used when admin imports or creates
 * equipment without explicit image URLs.
 */
export function getDefaultEquipmentImage(
  equipmentName: string = '',
  categoryHint: string = ''
): string {
  const name = equipmentName.toLowerCase();
  const cat = categoryHint.toLowerCase();

  if (name.includes('swaraj')) return '/images/equipment/swaraj-tractor.jpg';
  if (name.includes('rotavator') || name.includes('plough') || name.includes('cultivator')) {
    return '/images/equipment/shaktiman-rotavator.jpg';
  }
  if (name.includes('harvester') || name.includes('combine') || name.includes('thresher')) {
    return '/images/equipment/kubota-harvester.jpg';
  }
  if (name.includes('tiller') || name.includes('vst') || name.includes('pump')) {
    return '/images/equipment/vst-power-tiller.jpg';
  }
  if (name.includes('seed') || name.includes('drill') || name.includes('planter')) {
    return '/images/equipment/seed-drill.jpg';
  }
  if (name.includes('sprayer') || name.includes('boom')) {
    return '/images/equipment/boom-sprayer.jpg';
  }
  if (name.includes('tractor') || name.includes('mahindra')) {
    return '/images/equipment/mahindra-tractor.jpg';
  }

  for (const [slug, imgPath] of Object.entries(CATEGORY_DEFAULT_IMAGES)) {
    if (cat.includes(slug) || cat.includes(slug.replace(/-/g, ' ')) || cat.includes(slug.replace(/s$/, ''))) {
      return imgPath;
    }
  }

  if (cat.includes('tillage')) return '/images/equipment/shaktiman-rotavator.jpg';
  if (cat.includes('sowing')) return '/images/equipment/seed-drill.jpg';
  if (cat.includes('harvest')) return '/images/equipment/kubota-harvester.jpg';
  if (cat.includes('spray')) return '/images/equipment/boom-sprayer.jpg';
  if (cat.includes('irrigat')) return '/images/equipment/vst-power-tiller.jpg';

  return '/images/equipment/mahindra-tractor.jpg';
}
