"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, ExternalLink, BookmarkPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { saveSearch } from "@/lib/storage";
import type { Company } from "@/types";

type SortKey = "name" | "category" | "website";
const PAGE_SIZE = 5;

interface CompaniesTableProps {
  companies: Company[];
}

export function CompaniesTable({ companies }: CompaniesTableProps) {
  const searchParams = useSearchParams();
  const qFromUrl = searchParams.get("q") ?? "";
  const [search, setSearch] = useState("");
  const [saveSearchSuccess, setSaveSearchSuccess] = useState(false);

  useEffect(() => {
    if (qFromUrl) setSearch(qFromUrl);
  }, [qFromUrl]);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.website.toLowerCase().includes(q)
    );
  }, [companies, search]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      const cmp = String(aVal).localeCompare(String(bVal), undefined, { sensitivity: "base" });
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE) || 1;
  const paginated = useMemo(
    () => sorted.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE),
    [sorted, page]
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 flex-1 max-w-md">
          <Input
            placeholder="Search companies..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="flex-1"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const name = search.trim() || "Untitled search";
              saveSearch(name, search.trim());
              setSaveSearchSuccess(true);
              setTimeout(() => setSaveSearchSuccess(false), 2000);
            }}
            title="Save this search to Saved Searches"
          >
            <BookmarkPlus className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">{saveSearchSuccess ? "Saved" : "Save search"}</span>
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left">
                  <button
                    type="button"
                    onClick={() => handleSort("name")}
                    className="flex items-center gap-1 px-4 py-3 font-medium hover:bg-muted"
                  >
                    Name {sortKey === "name" && (sortDir === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />)}
                  </button>
                </th>
                <th className="text-left">
                  <button
                    type="button"
                    onClick={() => handleSort("category")}
                    className="flex items-center gap-1 px-4 py-3 font-medium hover:bg-muted"
                  >
                    Category {sortKey === "category" && (sortDir === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />)}
                  </button>
                </th>
                <th className="text-left">
                  <button
                    type="button"
                    onClick={() => handleSort("website")}
                    className="flex items-center gap-1 px-4 py-3 font-medium hover:bg-muted"
                  >
                    Website {sortKey === "website" && (sortDir === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />)}
                  </button>
                </th>
                <th className="px-4 py-3 font-medium text-left">Description</th>
                <th className="w-24 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {paginated.map((company) => (
                <tr key={company.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/companies/${company.id}`} className="text-primary hover:underline">
                      {company.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary">{company.category}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    >
                      {new URL(company.website).hostname}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-muted-foreground">
                    {company.description}
                  </td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/companies/${company.id}`}>View</Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, sorted.length)} of {sorted.length}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
