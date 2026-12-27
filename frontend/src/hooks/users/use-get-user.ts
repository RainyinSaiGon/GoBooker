import { useQuery } from "@tanstack/react-query";
import { apiClient, PaginatedUsersResponse } from "../api-client";
import { userQueryKeys } from "./user-query-keys";

export function useUsers(page: number, query: string) {
  return useQuery({
    queryKey: [...userQueryKeys.all, page, query],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<PaginatedUsersResponse>("/users", {
          params: { page, query },
          signal,
        })
      ).data,
  });
}
