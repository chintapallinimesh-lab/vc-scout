"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSavedSearches, deleteSavedSearch } from "@/lib/storage";
import type { SavedSearch } from "@/types";

export function SavedSearchesView() {
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const router = useRouter();

  const refresh = () => setSearches(getSavedSearches());

  useEffect(() => {
    refresh();
  }, []);

  const handleRun = (s: SavedSearch) => {
    router.push(`/companies?q=${encodeURIComponent(s.query)}`);
  };

  const handleDelete = (id: string) => {
    deleteSavedSearch(id);
    refresh();
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Use “Save search” on the Companies page to save the current query here. Saved searches are stored in your browser (localStorage).
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {searches.map((s) => (
          <Card key={s.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">{s.name}</CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDelete(s.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground truncate" title={s.query}>
                “{s.query}”
              </p>
              <Button variant="outline" size="sm" onClick={() => handleRun(s)}>
                <Search className="h-3 w-3 mr-1" />
                Run search
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      {searches.length === 0 && (
        <p className="text-muted-foreground text-sm">No saved searches yet. Go to Companies, enter a search, and click “Save search” to add one.</p>
      )}
    </div>
  );
}
