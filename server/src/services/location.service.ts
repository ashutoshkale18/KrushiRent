import { Location } from '../models/Location.js';
import { ApiError } from '../utils/ApiError.js';

export const getAllTalukas = async () => {
  return Location.find({ type: 'taluka', active: true })
    .select('-__v')
    .sort({ taluka: 1 });
};

export const getVillagesByTaluka = async (talukaId: string) => {
  const taluka = await Location.findOne({ _id: talukaId, type: 'taluka' });
  if (!taluka) {
    throw new ApiError(404, 'Taluka not found');
  }

  return Location.find({ 
    type: 'village', 
    taluka: taluka.taluka,
    active: true 
  })
  .select('-__v')
  .sort({ village: 1 });
};

export const getAllLocations = async (page: number = 1, limit: number = 50) => {
  const skip = (page - 1) * limit;
  const [data, total] = await Promise.all([
    Location.find().skip(skip).limit(limit).sort({ district: 1, taluka: 1, village: 1 }),
    Location.countDocuments()
  ]);

  return { data, total };
};
