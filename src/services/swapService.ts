import type { MeetingCoordinate, Student, SwapRequest } from '@/constants/types';
import { resolveAvatarUrls } from '@/services/avatarService';
import { throwApiErrorIfPresent } from '@/services/apiError';
import { getSupabaseClient } from '@/services/supabase';

type SwapStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
type MeetingMode = 'Offline' | 'Online';

type SwapRow = {
  id: string;
  requester_id: string;
  recipient_id: string;
  skill_offered: string;
  skill_requested: string;
  status: SwapStatus;
  meeting_mode: MeetingMode | null;
  meeting_detail: string | null;
  meeting_latitude: number | null;
  meeting_longitude: number | null;
  scheduled_at: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

type ProfileRow = {
  id: string;
  full_name: string;
  major: string;
  academic_year: string;
  avatar_url: string | null;
  bio: string;
  availability: string;
};

type RatingRow = {
  swap_id: string;
  stars: number;
  review: string;
  feedback_tags: string[];
};

export type SwapListResult = {
  requests: SwapRequest[];
  partnersById: Record<string, Student>;
};

const SWAP_COLUMNS =
  'id,requester_id,recipient_id,skill_offered,skill_requested,status,meeting_mode,meeting_detail,meeting_latitude,meeting_longitude,scheduled_at,created_at,updated_at,completed_at';

async function getSignedInUser() {
  const { data, error } = await getSupabaseClient().auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error('A signed-in user is required');
  return data.user;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function mapStatus(status: SwapStatus): SwapRequest['status'] {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'accepted':
      return 'Accepted';
    case 'declined':
      return 'Declined';
    case 'cancelled':
      return 'Cancelled';
    case 'completed':
      return 'Completed';
  }
}

function mapPartner(profile: ProfileRow, image: string): Student {
  return {
    id: profile.id,
    name: profile.full_name || 'SkillSwap member',
    major: profile.major || '',
    year: profile.academic_year || '',
    image,
    teaches: [],
    learns: [],
    match: 0,
    bio: profile.bio || '',
    availability: profile.availability || '',
    color: '#e4e0ff',
  };
}

export const swapService = {
  async listMySwaps(): Promise<SwapListResult> {
    const client = getSupabaseClient();
    const user = await getSignedInUser();
    const [outgoingResult, incomingResult] = await Promise.all([
      client
        .from('swaps')
        .select(SWAP_COLUMNS)
        .eq('requester_id', user.id)
        .order('created_at', { ascending: false }),
      client
        .from('swaps')
        .select(SWAP_COLUMNS)
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    throwApiErrorIfPresent(outgoingResult);
    throwApiErrorIfPresent(incomingResult);

    const rows: SwapRow[] = [
      ...(outgoingResult.data ?? []),
      ...(incomingResult.data ?? []),
    ];
    rows.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    if (!rows.length) return { requests: [], partnersById: {} };

    const partnerIds = [...new Set(
      rows.map((row) =>
        row.requester_id === user.id ? row.recipient_id : row.requester_id
      )
    )];
    const profileResult = await client
      .from('profiles')
      .select('id,full_name,major,academic_year,avatar_url,bio,availability')
      .in('id', partnerIds);
    throwApiErrorIfPresent(profileResult);
    const profileData = profileResult.data;
    const profileRows = (profileData ?? []) as ProfileRow[];
    const avatarUrls = await resolveAvatarUrls(profileRows.map((profile) => profile.avatar_url));

    const partnersById: Record<string, Student> = {};
    for (const profile of profileRows) {
      partnersById[profile.id] = mapPartner(
        profile,
        profile.avatar_url ? avatarUrls.get(profile.avatar_url) ?? '' : ''
      );
    }

    const completedIds = rows
      .filter((row) => row.status === 'completed')
      .map((row) => row.id);
    const ratingsBySwapId = new Map<string, RatingRow>();
    if (completedIds.length) {
      const ratingResult = await client
        .from('ratings')
        .select('swap_id,stars,review,feedback_tags')
        .eq('reviewer_id', user.id)
        .in('swap_id', completedIds);
      throwApiErrorIfPresent(ratingResult);
      const ratingData = ratingResult.data;
      for (const rating of (ratingData ?? []) as RatingRow[]) {
        ratingsBySwapId.set(rating.swap_id, rating);
      }
    }

    const requests = rows.map((row): SwapRequest => {
      const isOutgoing = row.requester_id === user.id;
      const rating = ratingsBySwapId.get(row.id);
      return {
        id: row.id,
        studentId: isOutgoing ? row.recipient_id : row.requester_id,
        direction: isOutgoing ? 'outgoing' : 'incoming',
        give: isOutgoing ? row.skill_offered : row.skill_requested,
        get: isOutgoing ? row.skill_requested : row.skill_offered,
        status: mapStatus(row.status),
        date: formatDate(row.created_at),
        meetingMode: row.meeting_mode ?? undefined,
        meetingDetail: row.meeting_detail ?? undefined,
        meetingCoordinates: row.meeting_latitude !== null && row.meeting_longitude !== null
          ? { latitude: row.meeting_latitude, longitude: row.meeting_longitude }
          : undefined,
        scheduledAt: row.scheduled_at ?? undefined,
        rating: rating?.stars,
        review: rating?.review || undefined,
        feedbackTags: rating?.feedback_tags ?? undefined,
        completedAt: row.status === 'completed'
          ? formatDate(row.completed_at ?? row.updated_at)
          : undefined,
      };
    });

    return { requests, partnersById };
  },

  async createRequest(
    recipientId: string,
    skillOffered: string,
    skillRequested: string
  ): Promise<void> {
    const client = getSupabaseClient();
    const user = await getSignedInUser();
    const offered = skillOffered.trim();
    const requested = skillRequested.trim();
    if (recipientId === user.id) throw new Error('Cannot request a swap with yourself');
    if (
      offered.length < 1 ||
      offered.length > 80 ||
      requested.length < 1 ||
      requested.length > 80
    ) {
      throw new Error('Swap skills must be between 1 and 80 characters');
    }

    const existingResult = await client
      .from('swaps')
      .select('id')
      .eq('requester_id', user.id)
      .eq('recipient_id', recipientId)
      .eq('status', 'pending')
      .maybeSingle();
    throwApiErrorIfPresent(existingResult);
    const existing = existingResult.data;
    if (existing) throw new Error('A pending request already exists for this student');

    const result = await client.from('swaps').insert({
      requester_id: user.id,
      recipient_id: recipientId,
      skill_offered: offered,
      skill_requested: requested,
    });
    throwApiErrorIfPresent(result);
  },

  async respondToRequest(
    id: string,
    status: 'accepted' | 'declined',
    meeting?: {
      mode: MeetingMode;
      detail: string;
      scheduledAt: string;
      coordinates?: MeetingCoordinate;
    }
  ): Promise<void> {
    const client = getSupabaseClient();
    await getSignedInUser();
    let update: {
      status: 'accepted' | 'declined';
      meeting_mode?: MeetingMode;
      meeting_detail?: string;
      meeting_latitude?: number | null;
      meeting_longitude?: number | null;
      scheduled_at?: string;
    };
    if (status === 'accepted') {
      const detail = meeting?.detail.trim() ?? '';
      if (!meeting || !detail || detail.length > 1000) {
        throw new Error('A valid meeting mode and detail are required');
      }
      const scheduledAt = new Date(meeting.scheduledAt);
      if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
        throw new Error('The swap schedule must be a valid future date and time');
      }
      if (meeting.mode === 'Online' && !/^https?:\/\/.+/i.test(detail)) {
        throw new Error('Online meeting details must be a complete URL');
      }
      const coordinates = meeting.coordinates;
      if (
        coordinates &&
        (
          meeting.mode !== 'Offline' ||
          !Number.isFinite(coordinates.latitude) ||
          !Number.isFinite(coordinates.longitude) ||
          coordinates.latitude < -90 ||
          coordinates.latitude > 90 ||
          coordinates.longitude < -180 ||
          coordinates.longitude > 180
        )
      ) {
        throw new Error('A valid map point is required for an offline meeting');
      }
      update = {
        status,
        meeting_mode: meeting.mode,
        meeting_detail: detail,
        meeting_latitude: coordinates?.latitude ?? null,
        meeting_longitude: coordinates?.longitude ?? null,
        scheduled_at: scheduledAt.toISOString(),
      };
    } else {
      update = { status };
    }
    const result = await client
      .from('swaps')
      .update(update)
      .eq('id', id)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();
    throwApiErrorIfPresent(result);
    const { data } = result;
    if (!data) throw new Error('This pending swap request is no longer available');
  },

  async cancelRequest(id: string): Promise<void> {
    const client = getSupabaseClient();
    const user = await getSignedInUser();
    const result = await client
      .from('swaps')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .eq('requester_id', user.id)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();
    throwApiErrorIfPresent(result);
    const { data } = result;
    if (!data) throw new Error('This pending swap request can no longer be cancelled');
  },

  async completeRequest(id: string): Promise<void> {
    const client = getSupabaseClient();
    await getSignedInUser();
    const result = await client
      .from('swaps')
      .update({ status: 'completed' })
      .eq('id', id)
      .eq('status', 'accepted')
      .select('id')
      .maybeSingle();
    throwApiErrorIfPresent(result);
    const { data } = result;
    if (!data) throw new Error('Only an accepted swap can be completed');
  },

  async saveRating(
    id: string,
    stars: number,
    review: string,
    feedbackTags: string[]
  ): Promise<void> {
    const client = getSupabaseClient();
    const user = await getSignedInUser();
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      throw new Error('Rating must be between one and five stars');
    }
    if (review.length > 2000) throw new Error('Review is too long');
    const swapResult = await client
      .from('swaps')
      .select('requester_id,recipient_id,status')
      .eq('id', id)
      .single();
    throwApiErrorIfPresent(swapResult);
    const swap = swapResult.data;
    if (!swap) throw new Error('Swap request was not found');
    if (swap.status !== 'completed') throw new Error('Ratings require a completed swap');

    const revieweeId = swap.requester_id === user.id
      ? swap.recipient_id
      : swap.requester_id;
    const existingRatingResult = await client
      .from('ratings')
      .select('id')
      .eq('swap_id', id)
      .eq('reviewer_id', user.id)
      .maybeSingle();
    throwApiErrorIfPresent(existingRatingResult);
    const existingRating = existingRatingResult.data;

    if (existingRating) {
      const result = await client
        .from('ratings')
        .update({
          stars,
          review: review.trim(),
          feedback_tags: feedbackTags,
        })
        .eq('id', existingRating.id)
        .eq('reviewer_id', user.id)
        .select('id')
        .maybeSingle();
      throwApiErrorIfPresent(result);
      const { data } = result;
      if (!data) throw new Error('The existing rating could not be updated');
      return;
    }

    const result = await client.from('ratings').insert({
      swap_id: id,
      reviewer_id: user.id,
      reviewee_id: revieweeId,
      stars,
      review: review.trim(),
      feedback_tags: feedbackTags,
    });
    throwApiErrorIfPresent(result);
  },
};
