import { getSupabaseClient } from '@/services/supabase';
import { throwApiErrorIfPresent } from '@/services/apiError';

export type SwapMessage = {
  id: string;
  swap_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

function sortMessages(messages: SwapMessage[]): SwapMessage[] {
  return messages.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
}

export const chatService = {
  async listMessages(swapId: string): Promise<SwapMessage[]> {
    const result = await getSupabaseClient()
      .from('swap_messages')
      .select('id,swap_id,sender_id,body,created_at')
      .eq('swap_id', swapId)
      .order('created_at', { ascending: true });
    throwApiErrorIfPresent(result);
    const { data } = result;
    return sortMessages((data ?? []) as SwapMessage[]);
  },

  async sendMessage(swapId: string, senderId: string, body: string): Promise<SwapMessage> {
    const message = body.trim();
    if (!message || message.length > 4000) {
      throw new Error('Pesan harus berisi 1 sampai 4000 karakter.');
    }

    const result = await getSupabaseClient()
      .from('swap_messages')
      .insert({ swap_id: swapId, sender_id: senderId, body: message })
      .select('id,swap_id,sender_id,body,created_at')
      .single();
    throwApiErrorIfPresent(result);
    return result.data as SwapMessage;
  },

  subscribe(
    swapId: string,
    onMessage: (message: SwapMessage) => void,
    onError?: () => void
  ): () => void {
    const client = getSupabaseClient();
    const channel = client
      .channel(`swap-chat:${swapId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'swap_messages',
          filter: `swap_id=eq.${swapId}`,
        },
        (payload) => onMessage(payload.new as SwapMessage)
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onError?.();
      });

    return () => {
      void client.removeChannel(channel);
    };
  },
};

export { sortMessages };
