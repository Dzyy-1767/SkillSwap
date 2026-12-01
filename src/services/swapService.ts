import type { Student, SwapRequest } from '@/constants/types';

export const swapService = {
  createRequest(student: Student, fromSkill = 'Presentation design'): SwapRequest {
    return {
      id: Date.now(),
      studentId: student.id,
      direction: 'outgoing',
      give: fromSkill,
      get: student.teaches[0] ?? 'General Knowledge',
      status: 'Pending',
      date: 'Sent just now',
    };
  },

  completeSwap(
    requests: SwapRequest[],
    id: number,
    rating?: number,
    review?: string,
    feedbackTags?: string[]
  ): SwapRequest[] {
    return requests.map((item) =>
      item.id === id
        ? {
            ...item,
            status: 'Completed',
            rating: rating ?? item.rating,
            review: review ?? item.review,
            feedbackTags: feedbackTags ?? item.feedbackTags,
            completedAt: 'Just now',
          }
        : item
    );
  },

  rateSwap(
    requests: SwapRequest[],
    id: number,
    rating: number,
    review?: string,
    feedbackTags?: string[]
  ): SwapRequest[] {
    return requests.map((item) =>
      item.id === id
        ? {
            ...item,
            rating,
            review: review ?? item.review,
            feedbackTags: feedbackTags ?? item.feedbackTags,
          }
        : item
    );
  },
};
