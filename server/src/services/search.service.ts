import { SearchLog } from '../models/SearchLog.js';
import type { z } from 'zod';
import type { searchLogSchema } from '../validators/index.js';

export const logSearch = async (data: z.infer<typeof searchLogSchema>['body']) => {
  return SearchLog.create({
    ...data,
    normalizedQuery: data.query.toLowerCase().trim(),
  } as any);
};

export const getSearchAnalytics = async () => {
  // Simple aggregation for most common searches
  const topSearches = await SearchLog.aggregate([
    { $group: { _id: '$normalizedQuery', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 }
  ]);

  const recentSearches = await SearchLog.find()
    .sort({ timestamp: -1 })
    .limit(20);

  return { topSearches, recentSearches };
};
