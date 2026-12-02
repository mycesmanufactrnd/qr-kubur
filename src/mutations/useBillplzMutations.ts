import { trpc } from '@/utils/trpc';
import { skipToken } from '@tanstack/react-query';

// Receipt fields for a successful Billplz payment, or null when the order has
// no successful online payment (failed, pending, QR, or not a Billplz order).
export function useGetBillplzReceipt(orderNo?: string | null) {
  return trpc.billplz.getReceipt.useQuery(
    orderNo ? { orderNo } : skipToken,
    { retry: false },
  );
}
