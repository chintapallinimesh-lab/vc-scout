// Core company type (from mock data)
export interface Company {
  id: string;
  name: string;
  website: string;
  category: string;
  description: string;
}

// Enrichment result from /api/enrich
export interface EnrichmentResult {
  summary: string;
  bulletPoints: string[];
  keywords: string[];
  signals: string[];
  sources: { url: string; fetchedAt: string }[];
}

// Stored per-company (localStorage)
export interface CompanyNotes {
  companyId: string;
  notes: string;
  lastEnrichedAt?: string; // ISO timestamp
  enrichment?: EnrichmentResult;
}

// List of companies (localStorage)
export interface CompanyList {
  id: string;
  name: string;
  companyIds: string[];
  createdAt: string; // ISO
  updatedAt: string;
}

// Saved search (localStorage)
export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  filters?: Record<string, string>;
  createdAt: string;
}
