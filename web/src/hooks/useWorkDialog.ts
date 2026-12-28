"use client";

import { usePathname } from "next/navigation";
import { useCallback } from "react";

// A gallery click retains filters and scroll. A reload or shared link serves
// the standalone HTML page for the same path.
export function useWorkDialog<T extends { id: string }>(collection: "projects" | "oss", items: readonly T[]) {
  const pathname = usePathname();
  const selected = items.find(item => pathname === `/${collection}/${item.id}/`) ?? null;
  const open = useCallback((item: T) => {
    window.history.pushState(null, "", `/${collection}/${item.id}/`);
  }, [collection]);
  const close = useCallback(() => window.history.back(), []);
  return [selected, open, close] as const;
}
