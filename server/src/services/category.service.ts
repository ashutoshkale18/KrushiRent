import mongoose from 'mongoose';
import { EquipmentCategory } from '../models/EquipmentCategory.js';
import { ApiError } from '../utils/ApiError.js';
import slugify from 'slugify';

export const getAllCategories = async () => {
  return EquipmentCategory.find({ active: true })
    .select('-__v')
    .sort({ sortOrder: 1 });
};

export const createCategory = async (data: any) => {
  const slug = slugify(data.name.en, { lower: true, strict: true });
  
  const existing = await EquipmentCategory.findOne({ slug });
  if (existing) {
    throw new ApiError(400, 'Category with this name already exists');
  }

  return EquipmentCategory.create({ ...data, slug });
};

export const updateCategory = async (id: string, data: any) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Category ID');
  }

  if (data.name && data.name.en) {
    data.slug = slugify(data.name.en, { lower: true, strict: true });
    const existing = await EquipmentCategory.findOne({ slug: data.slug, _id: { $ne: id } });
    if (existing) {
      throw new ApiError(400, 'Category with this name already exists');
    }
  }

  const category = await EquipmentCategory.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  return category;
};

export const deleteCategory = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Category ID');
  }

  const category = await EquipmentCategory.findById(id);
  
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  
  // Soft delete
  category.active = false;
  await category.save();
  return null;
};
