import { useMemo, useEffect } from "react";
import { useSearch, useLocation as useWouterLocation } from "wouter";

const LS_KEY = "aads_location_pref";

export function useActiveLocationId(): number | null {
  const search = useSearch();
  return useMemo<number | null>(() => {
    const params = new URLSearchParams(search);
    const urlLoc = params.get("location");
    if (urlLoc) {
      const n = Number(urlLoc);
      if (n > 0) return n;
    }
    try {
      const stored = localStorage.getItem(LS_KEY);
      return stored ? (Number(stored) || null) : null;
    } catch {
      return null;
    }
  }, [search]);
}

export function useLocationPreference() {
  const search = useSearch();
  const [currentPath, navigate] = useWouterLocation();

  const locationId = useMemo<number | null>(() => {
    const params = new URLSearchParams(search);
    const urlLoc = params.get("location");
    if (urlLoc) {
      const n = Number(urlLoc);
      if (n > 0) return n;
    }
    try {
      const stored = localStorage.getItem(LS_KEY);
      return stored ? (Number(stored) || null) : null;
    } catch {
      return null;
    }
  }, [search]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const urlLoc = params.get("location");
    if (urlLoc) {
      const n = Number(urlLoc);
      if (n > 0) {
        try { localStorage.setItem(LS_KEY, String(n)); } catch {}
      }
    } else {
      try {
        const stored = localStorage.getItem(LS_KEY);
        if (stored) {
          const n = Number(stored);
          if (n > 0) {
            params.set("location", stored);
            navigate(`${currentPath}?${params.toString()}`, { replace: true });
          }
        }
      } catch {}
    }
  }, []);

  const setLocationId = (id: number | null) => {
    try {
      if (id !== null) {
        localStorage.setItem(LS_KEY, String(id));
      } else {
        localStorage.removeItem(LS_KEY);
      }
    } catch {}
    const params = new URLSearchParams(search);
    if (id !== null) {
      params.set("location", String(id));
    } else {
      params.delete("location");
    }
    const newSearch = params.toString();
    navigate(`${currentPath}${newSearch ? `?${newSearch}` : ""}`, { replace: true });
  };

  return { locationId, setLocationId };
}

export function withLocation(href: string, locationId: number | null): string {
  if (!locationId) return href;
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}location=${locationId}`;
}
