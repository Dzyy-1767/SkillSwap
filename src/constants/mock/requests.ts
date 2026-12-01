import type { SwapRequest } from '@/constants/types';

export const initialRequests: SwapRequest[] = [
  {
    id: 1,
    studentId: 2,
    direction: 'incoming',
    give: 'Guitar basics',
    get: 'Portrait photography',
    status: 'Pending',
    date: 'Today',
  },
  {
    id: 2,
    studentId: 3,
    direction: 'outgoing',
    give: 'Figma',
    get: 'Conversational Spanish',
    status: 'Accepted',
    date: 'Tomorrow, 3:00 PM',
  },
  {
    id: 3,
    studentId: 1,
    direction: 'outgoing',
    give: 'Guitar basics',
    get: 'Python',
    status: 'Pending',
    date: 'Sent Monday',
  },
  {
    id: 4,
    studentId: 5,
    direction: 'outgoing',
    give: 'Presentation design',
    get: 'Illustration',
    status: 'Completed',
    date: 'Last Friday',
    rating: 5,
    review: 'Sangat sabar dan penjelasannya mudah dipahami! Recommended partner swap.',
    feedbackTags: ['Sangat Membantu', 'Ramah', 'Penjelasan Jelas'],
    completedAt: 'Last Friday',
  },
];
