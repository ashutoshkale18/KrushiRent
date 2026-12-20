import mongoose, { Schema } from 'mongoose';

/**
 * Atomic counter for generating sequential transaction numbers.
 * Uses $inc to guarantee uniqueness even under concurrent requests.
 */
const counterSchema = new Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

export const Counter = mongoose.model('Counter', counterSchema);

/**
 * Get the next sequential number for the given counter key.
 * Returns the incremented value (1-indexed).
 */
export const getNextSequence = async (counterId: string): Promise<number> => {
  const result = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return result!.seq;
};
