"use client";

import { useCallback, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { pageFrom, withParams } from "./listParams";

const urlKey = (path: string) => `list-url:${path}`;
const searchKey = (path: string) => `list-search:${path}`;

/**
 * A list's page and filters, kept in the URL so a refresh, Back or a shared
 * link brings the same view back. Changing a filter returns to page 1.
 */
export function useListUrl() {
  const params = useSearchParams();
  const pathname = usePathname();
  const query = params.toString();

  useEffect(() => {
    sessionStorage.setItem(urlKey(pathname), query ? `${pathname}?${query}` : pathname);
  }, [pathname, query]);

  const setParams = useCallback((changes: Record<string, string | number | null | undefined>) => {
    const next = withParams(window.location.search, { page: null, ...changes });
    window.history.replaceState(null, "", next ? `${window.location.pathname}?${next}` : window.location.pathname);
  }, []);
  const page = pageFrom(params.get("page"));
  const setPage = useCallback((n: number) => setParams({ page: n > 1 ? n : null }), [setParams]);

  return { params, page, setPage, setParams };
}

/** The list as it was last seen, for "back to the list" links. */
export const lastListUrl = (path: string): string =>
  (typeof window !== "undefined" && sessionStorage.getItem(urlKey(path))) || path;

/** Search text can be a patient's name, so it stays in this browser tab and out of the URL. */
export const savedSearch = (path: string): string =>
  (typeof window !== "undefined" && sessionStorage.getItem(searchKey(path))) || "";
export const saveSearch = (path: string, text: string) => sessionStorage.setItem(searchKey(path), text);
