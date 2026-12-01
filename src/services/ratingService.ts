import { getSupabaseClient } from '@/services/supabase';
import { throwApiErrorIfPresent } from '@/services/apiError';

type RatingSummaryRow = {
  profile_id: string;
  average_rating: number;
  rating_count: number;
};

export type PublicRatingSummary = {
  average: number | null;
  count: number;
};

async function getPublicSummaries(
  profileIds: string[]
): Promise<Record<string, PublicRatingSummary>> {
  const uniqueIds = [...new Set(profileIds)];
  if (!uniqueIds.length) return {};

  const result = await getSupabaseClient().rpc(
    'get_public_rating_summaries',
    { profile_ids: uniqueIds }
  );
  throwApiErrorIfPresent(result);
  const { data } = result;

  const summaries: Record<string, PublicRatingSummary> = {};
  for (const row of (data ?? []) as RatingSummaryRow[]) {
    summaries[row.profile_id] = {
      average: Number(row.average_rating),
      count: Number(row.rating_count),
    };
  }
  return summaries;
}

export const ratingService = {
  getPublicSummaries,
  async getPublicSummary(profileId: string): Promise<PublicRatingSummary> {
    const summaries = await getPublicSummaries([profileId]);
    return summaries[profileId] ?? { average: null, count: 0 };
  },
};
