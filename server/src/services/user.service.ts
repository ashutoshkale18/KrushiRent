import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import mongoose from 'mongoose';

export const getFavorites = async (userId: string) => {
  const user = await User.findById(userId).populate('favorites');
  if (!user) throw new ApiError(404, 'User not found');
  return user.favorites;
};

export const addFavorite = async (userId: string, equipmentId: string) => {
  if (!mongoose.Types.ObjectId.isValid(equipmentId)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $addToSet: { favorites: equipmentId } },
    { new: true, upsert: true } // Upsert is useful here if user docs are created lazily
  ).populate('favorites');

  return user.favorites;
};

export const removeFavorite = async (userId: string, equipmentId: string) => {
  if (!mongoose.Types.ObjectId.isValid(equipmentId)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { favorites: equipmentId } },
    { new: true }
  ).populate('favorites');

  if (!user) throw new ApiError(404, 'User not found');

  return user.favorites;
};
