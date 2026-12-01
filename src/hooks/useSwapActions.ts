import { useSwaps } from '@/context/SwapContext';

// Re-export hook for direct swap action access
export function useSwapActions() {
  const { submitRequest, completeSwap, rateSwap } = useSwaps();
  return { submitRequest, completeSwap, rateSwap };
}
