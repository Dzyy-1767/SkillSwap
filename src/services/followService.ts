import type { FollowStatus, FollowSummary } from '@/constants/types';
import { getSupabaseClient } from '@/services/supabase';
import { throwApiErrorIfPresent } from '@/services/apiError';

type FollowSummaryRow = {
  profile_id: string;
  followers_count: number;
  following_count: number;
  is_following: boolean;
  is_follower: boolean;
};

export function deriveFollowStatus(isFollowing: boolean, isFollower: boolean): FollowStatus {
  if (isFollowing && isFollower) return 'mutual';
  if (isFollowing) return 'following';
  if (isFollower) return 'follower';
  return 'none';
}

export const EMPTY_FOLLOW_SUMMARY: FollowSummary = {
  followersCount: 0,
  followingCount: 0,
  isFollowing: false,
  isFollower: false,
  status: 'none',
};

async function getSummaries(profileIds: string[]): Promise<Record<string, FollowSummary>> {
  const uniqueIds = [...new Set(profileIds.filter(Boolean))];
  if (!uniqueIds.length) return {};

  const result = await getSupabaseClient().rpc('get_follow_summaries', {
    profile_ids: uniqueIds,
  });
  throwApiErrorIfPresent(result);

  const summaries: Record<string, FollowSummary> = {};
  for (const row of (result.data ?? []) as FollowSummaryRow[]) {
    const isFollowing = Boolean(row.is_following);
    const isFollower = Boolean(row.is_follower);
    summaries[row.profile_id] = {
      followersCount: Number(row.followers_count) || 0,
      followingCount: Number(row.following_count) || 0,
      isFollowing,
      isFollower,
      status: deriveFollowStatus(isFollowing, isFollower),
    };
  }
  return summaries;
}

export const followService = {
  getSummaries,

  async getSummary(profileId: string): Promise<FollowSummary> {
    const summaries = await getSummaries([profileId]);
    return summaries[profileId] ?? EMPTY_FOLLOW_SUMMARY;
  },

  async follow(followerId: string, followingId: string): Promise<void> {
    const result = await getSupabaseClient()
      .from('user_follows')
      .insert({ follower_id: followerId, following_id: followingId });
    throwApiErrorIfPresent(result);
  },

  async unfollow(followerId: string, followingId: string): Promise<void> {
    const result = await getSupabaseClient()
      .from('user_follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);
    throwApiErrorIfPresent(result);
  },
};
