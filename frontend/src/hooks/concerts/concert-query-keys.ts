export const concertQueryKeys = {
  all: ["concerts"] as const,
  list: (page: number, query: string, upcoming: boolean) =>
    ["concerts", "list", page, query, upcoming] as const,
  detail: (id: string) => ["concerts", "detail", id] as const,
  seats: (id: string) => ["concerts", "detail", id, "seats"] as const,
};
