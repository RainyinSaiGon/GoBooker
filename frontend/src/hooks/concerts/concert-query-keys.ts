export const concertQueryKeys = {
  all: ["concerts"] as const,
  list: (page: number, location: string) => ["concerts", "list", page, location] as const,
  detail: (id: string) => ["concerts", "detail", id] as const,
  seats: (id: string) => ["concerts", "detail", id, "seats"] as const,
};
