import { useEffect, useState } from "react";
import { api } from "../utils/api";

export const DEFAULT_PALETTE = [
  "#5E7B6C",
  "#8CA39B",
  "#3D5A4F",
  "#A2B9B0",
  "#768F81",
];

// The visitor's palette from the server, or the default colours until it
// loads (or if the request fails or returns something unexpected).
// Changing refreshKey fetches it again.
export function usePalette(refreshKey) {
  const [palette, setPalette] = useState(DEFAULT_PALETTE);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/colors")
      .then(({ data }) => {
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setPalette(data);
        }
      })
      .catch((error) => console.error("Failed to fetch color palette:", error));
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return palette;
}
