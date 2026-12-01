export type Screen = 'home' | 'discover' | 'swaps' | 'profile';
export type AuthMode = 'login' | 'register';

export type Student = {
  id: number;
  name: string;
  major: string;
  year: string;
  image: string;
  teaches: string[];
  learns: string[];
  match: number;
  rating: string;
  sessions: number;
  bio: string;
  availability: string;
  color: string;
};

export type SwapRequest = {
  id: number;
  studentId: number;
  direction: 'incoming' | 'outgoing';
  give: string;
  get: string;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Completed';
  date: string;
  meetingMode?: 'Offline' | 'Online';
  meetingDetail?: string;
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
  availability: string;
  bio: string;
  teaches: string[];
  learns: string[];
};
