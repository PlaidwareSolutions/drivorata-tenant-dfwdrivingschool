import { useQuery } from "@tanstack/react-query";
import type { SchoolData } from "@shared/schema";

export function useSchool() {
  return useQuery<SchoolData>({
    queryKey: ["/api/school"],
    staleTime: 1000 * 60 * 10,
  });
}
