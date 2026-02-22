"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  getNotes,
  setNotes,
  setEnrichmentResult,
  getLists,
  addCompanyToList,
} from "@/lib/storage";
import type { Company } from "@/types";
import type { EnrichmentResult } from "@/types";
import { SaveToListDialog } from "@/components/save-to-list-dialog";

interface CompanyProfileProps {
  company: Company;
}

export function CompanyProfile({ company }: CompanyProfileProps) {
  const [notes, setNotesState] = useState("");
  const [lastEnrichedAt, setLastEnrichedAt] = useState<string | null>(null);
  const [enrichment, setEnrichmentState] = useState<EnrichmentResult | null>(null);
  const [enrichLoading, setEnrichLoading] = useState(false);
  const [enrichError, setEnrichError] = useState<string | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [lists, setListsState] = useState<ReturnType<typeof getLists>>([]);

  const loadStored = useCallback(() => {
    const stored = getNotes(company.id);
    if (stored) {
      setNotesState(stored.notes);
      setLastEnrichedAt(stored.lastEnrichedAt ?? null);
      setEnrichmentState(stored.enrichment ?? null);
    }
    setListsState(getLists());
  }, [company.id]);

  useEffect(() => {
    loadStored();
  }, [loadStored]);

  const handleNotesBlur = () => {
    setNotes(company.id, notes, enrichment ?? undefined, lastEnrichedAt ?? undefined);
  };

  const handleEnrich = async () => {
    setEnrichLoading(true);
    setEnrichError(null);
    try {
      const res = await fetch("/api/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: company.website }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnrichError(data.error ?? "Enrichment failed");
        return;
      }
      const result = data as EnrichmentResult;
      setEnrichmentState(result);
      const now = new Date().toISOString();
      setLastEnrichedAt(now);
      setEnrichmentResult(company.id, result);
      setNotes(company.id, notes, result, now);
    } catch (e) {
      setEnrichError(e instanceof Error ? e.message : "Network error");
    } finally {
      setEnrichLoading(false);
    }
  };

  const handleSaveToList = (listId: string) => {
    addCompanyToList(listId, company.id);
    loadStored();
    setSaveDialogOpen(false);
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link href="/companies" className="hover:text-foreground">Companies</Link>
        <span>/</span>
        <span className="text-foreground">{company.name}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xl">{company.name}</CardTitle>
              <Badge variant="secondary">{company.category}</Badge>
            </div>
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              {company.website}
              <ExternalLink className="h-3 w-3" />
            </a>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">{company.description}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setSaveDialogOpen(true)} variant="outline" size="sm">
                <Save className="h-4 w-4 mr-1" />
                Save to list
              </Button>
              <Button
                onClick={handleEnrich}
                disabled={enrichLoading}
                size="sm"
              >
                {enrichLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    Enriching…
                  </>
                ) : (
                  "Enrich"
                )}
              </Button>
            </div>
            {lastEnrichedAt && (
              <p className="text-xs text-muted-foreground">
                Last enriched at: {new Date(lastEnrichedAt).toLocaleString()}
              </p>
            )}
            {enrichError && (
              <p className="text-sm text-destructive">{enrichError}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              className="min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Add notes about this company…"
              value={notes}
              onChange={(e) => setNotesState(e.target.value)}
              onBlur={handleNotesBlur}
            />
          </CardContent>
        </Card>
      </div>

      {enrichment && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Enrichment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="font-medium text-muted-foreground">Summary</p>
              <p>{enrichment.summary}</p>
            </div>
            {enrichment.bulletPoints?.length > 0 && (
              <div>
                <p className="font-medium text-muted-foreground">What they do</p>
                <ul className="list-inside list-disc space-y-1">
                  {enrichment.bulletPoints.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
            {enrichment.keywords?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {enrichment.keywords.map((k, i) => (
                  <Badge key={i} variant="outline">{k}</Badge>
                ))}
              </div>
            )}
            {enrichment.signals?.length > 0 && (
              <div>
                <p className="font-medium text-muted-foreground">Signals</p>
                <ul className="list-inside list-disc space-y-1">
                  {enrichment.signals.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {enrichment.sources?.length > 0 && (
              <div>
                <p className="font-medium text-muted-foreground">Sources</p>
                <ul className="space-y-1 text-muted-foreground">
                  {enrichment.sources.map((s, i) => (
                    <li key={i}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {s.url}
                      </a>
                      <span className="ml-1 text-xs">({s.fetchedAt})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <SaveToListDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        lists={lists}
        companyId={company.id}
        onSelect={handleSaveToList}
      />
    </div>
  );
}
