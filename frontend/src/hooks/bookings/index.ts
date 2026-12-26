import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, Booking } from "../api-client";
import { concertQueryKeys } from "../concerts/concert-query-keys";

const bookingsKey = ["bookings"] as const;

export function useMyBookings() {
  return useQuery({
    queryKey: bookingsKey,
    queryFn: async () => (await apiClient.get<{ bookings: Booking[] }>("/bookings")).data.bookings,
  });
}

/** Booking or cancelling changes the seat map and the free-seat counts too. */
function useRefreshAfterBooking() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: bookingsKey });
    queryClient.invalidateQueries({ queryKey: concertQueryKeys.all });
  };
}

export function useBookSeat(
  concertId: string,
  options: { onSuccess: (booking: Booking) => void; onError: (err: Error) => void },
) {
  const refresh = useRefreshAfterBooking();
  return useMutation({
    mutationFn: async (seatId: string) =>
      (await apiClient.post<Booking>(`/concerts/${concertId}/bookings`, { seat_id: seatId })).data,
    onSuccess: options.onSuccess,
    onError: options.onError,
    onSettled: refresh, // also after a failure: the seat may just have been taken
  });
}

export function useCancelBooking() {
  const refresh = useRefreshAfterBooking();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/bookings/${id}`);
    },
    onSettled: refresh,
  });
}
