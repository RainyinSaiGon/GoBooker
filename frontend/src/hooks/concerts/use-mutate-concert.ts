import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, Concert, ConcertInput } from "../api-client";
import { concertQueryKeys } from "./concert-query-keys";

interface Options<T = void> {
  onSuccess?: (result: T) => void;
  onError?: (err: Error) => void;
}

export function useCreateConcert(options?: Options<Concert>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (concert: ConcertInput) =>
      (await apiClient.post<Concert>("/concerts", concert)).data,
    onSuccess: (show) => {
      queryClient.invalidateQueries({ queryKey: concertQueryKeys.all });
      options?.onSuccess?.(show);
    },
    onError: options?.onError,
  });
}

export function useDeleteConcert(options?: Options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/concerts/${id}`);
    },
    onSuccess: () => {
      // The deleted concert's page is still open, so do not refetch it now. The
      // list refreshes when it is shown.
      queryClient.invalidateQueries({ queryKey: concertQueryKeys.all, refetchType: "none" });
      options?.onSuccess?.();
    },
    onError: options?.onError,
  });
}
