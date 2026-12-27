import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient, Concert, PaginatedConcertsResponse, Seat } from "../api-client";
import { concertQueryKeys } from "./concert-query-keys";

export function useConcerts(page: number, query: string, upcoming: boolean) {
  return useQuery({
    queryKey: concertQueryKeys.list(page, query, upcoming),
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<PaginatedConcertsResponse>("/concerts", {
        signal,
        params: { page, query, upcoming, size: 9 },
      });
      return response.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useConcert(id: string) {
  return useQuery({
    queryKey: concertQueryKeys.detail(id),
    queryFn: async () => (await apiClient.get<Concert>(`/concerts/${id}`)).data,
  });
}

/** Seats go stale quickly, so they refresh on their own while the page is open. */
export function useSeats(concertId: string) {
  return useQuery({
    queryKey: concertQueryKeys.seats(concertId),
    queryFn: async () =>
      (await apiClient.get<{ seats: Seat[] }>(`/concerts/${concertId}/seats`)).data.seats,
    staleTime: 0,
    refetchInterval: 10_000,
  });
}
