import { useQuery } from "@tanstack/react-query";
import type { AnnouncementData } from "@shared/schema";

export function useAnnouncement() {
  return useQuery<{ announcement: AnnouncementData | null }>({
    queryKey: ["/api/announcement"],
    staleTime: 1000 * 60 * 5,
  });
}
