/**
 * Client-side localStorage helpers for notes, lists, and saved searches.
 * Only call from client components (useEffect or event handlers).
 */

import type { CompanyNotes, CompanyList, SavedSearch } from "@/types";

const KEYS = {
  notes: "vc-scout-notes",
  lists: "vc-scout-lists",
  savedSearches: "vc-scout-saved-searches",
} as const;

function safeParse<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSet(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded or disabled
  }
}

// --- Notes (keyed by companyId) ---
export function getNotesMap(): Record<string, CompanyNotes> {
  return safeParse(KEYS.notes, {});
}

export function getNotes(companyId: string): CompanyNotes | null {
  return getNotesMap()[companyId] ?? null;
}

export function setNotes(companyId: string, notes: string, enrichment?: CompanyNotes["enrichment"], lastEnrichedAt?: string): void {
  const map = getNotesMap();
  const existing = map[companyId];
  map[companyId] = {
    companyId,
    notes,
    lastEnrichedAt: lastEnrichedAt ?? existing?.lastEnrichedAt,
    enrichment: enrichment ?? existing?.enrichment,
  };
  safeSet(KEYS.notes, map);
}

export function setEnrichmentResult(companyId: string, enrichment: CompanyNotes["enrichment"]): void {
  const map = getNotesMap();
  const existing = map[companyId];
  map[companyId] = {
    companyId,
    notes: existing?.notes ?? "",
    lastEnrichedAt: new Date().toISOString(),
    enrichment: enrichment ?? existing?.enrichment,
  };
  safeSet(KEYS.notes, map);
}

// --- Lists ---
export function getLists(): CompanyList[] {
  return safeParse(KEYS.lists, []);
}

export function getList(id: string): CompanyList | null {
  return getLists().find((l) => l.id === id) ?? null;
}

export function createList(name: string): CompanyList {
  const lists = getLists();
  const id = `list-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  const list: CompanyList = { id, name, companyIds: [], createdAt: now, updatedAt: now };
  lists.push(list);
  safeSet(KEYS.lists, lists);
  return list;
}

export function updateList(id: string, updates: Partial<Pick<CompanyList, "name" | "companyIds">>): void {
  const lists = getLists();
  const idx = lists.findIndex((l) => l.id === id);
  if (idx === -1) return;
  lists[idx] = { ...lists[idx], ...updates, updatedAt: new Date().toISOString() };
  safeSet(KEYS.lists, lists);
}

export function deleteList(id: string): void {
  safeSet(KEYS.lists, getLists().filter((l) => l.id !== id));
}

export function addCompanyToList(listId: string, companyId: string): void {
  const list = getList(listId);
  if (!list || list.companyIds.includes(companyId)) return;
  updateList(listId, { companyIds: [...list.companyIds, companyId] });
}

export function removeCompanyFromList(listId: string, companyId: string): void {
  const list = getList(listId);
  if (!list) return;
  updateList(listId, { companyIds: list.companyIds.filter((id) => id !== companyId) });
}

// --- Saved searches ---
export function getSavedSearches(): SavedSearch[] {
  return safeParse(KEYS.savedSearches, []);
}

export function saveSearch(name: string, query: string, filters?: Record<string, string>): SavedSearch {
  const searches = getSavedSearches();
  const id = `saved-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const item: SavedSearch = { id, name, query, filters, createdAt: new Date().toISOString() };
  searches.push(item);
  safeSet(KEYS.savedSearches, searches);
  return item;
}

export function deleteSavedSearch(id: string): void {
  safeSet(KEYS.savedSearches, getSavedSearches().filter((s) => s.id !== id));
}
