import type { SwapRequest } from '@/constants/types';

export const initialRequests: SwapRequest[] = [
  {
    id: 'mock-request-1',
    studentId: 'mock-student-2',
    direction: 'incoming',
    give: 'Guitar basics',
    get: 'Portrait photography',
    status: 'Pending',
    date: 'Today',
  },
  {
    id: 'mock-request-2',
    studentId: 'mock-student-3',
    direction: 'outgoing',
    give: 'Figma',
    get: 'Conversational Spanish',
    status: 'Accepted',
    date: 'Tomorrow, 3:00 PM',
  },
  {
    id: 'mock-request-3',
    studentId: 'mock-student-1',
    direction: 'outgoing',
    give: 'Guitar basics',
    get: 'Python',
    status: 'Pending',
    date: 'Sent Monday',
  },
  {
    id: 'mock-request-4',
    studentId: 'mock-student-5',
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
