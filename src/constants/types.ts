export type Screen = 'home' | 'discover' | 'swaps' | 'profile';
export type AuthMode = 'login' | 'register';

export type MeetingCoordinate = {
  latitude: number;
  longitude: number;
};

export type FollowStatus = 'none' | 'following' | 'follower' | 'mutual';

export type FollowSummary = {
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  isFollower: boolean;
  status: FollowStatus;
};

export type Student = {
  id: string;
  name: string;
  major: string;
  year: string;
  image: string;
  teaches: string[];
  learns: string[];
  match: number;
  rating?: string;
  ratingCount?: number;
  sessions?: number;
  bio: string;
  availability: string;
  color: string;
};

export type SwapRequest = {
  id: string;
  studentId: string;
  direction: 'incoming' | 'outgoing';
  give: string;
  get: string;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Cancelled' | 'Completed';
  date: string;
  meetingMode?: 'Offline' | 'Online';
  meetingDetail?: string;
  meetingCoordinates?: MeetingCoordinate;
  scheduledAt?: string;
  rating?: number;
  review?: string;
  feedbackTags?: string[];
  completedAt?: string;
};

export type UserProfile = {
  name: string;
  major: string;
  year: string;
  image: string;
  avatarPath?: string;
  availability: string;
  bio: string;
  teaches: string[];
  learns: string[];
};
