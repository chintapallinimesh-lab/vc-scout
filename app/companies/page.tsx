import { Suspense } from "react";
import { CompaniesTable } from "@/components/companies-table";
import companiesData from "@/data/companies.json";
import type { Company } from "@/types";

const companies: Company[] = companiesData as Company[];

function CompaniesTableFallback() {
  return (
    <div className="rounded-lg border border-border p-8 text-center text-muted-foreground">
      Loading companies…
    </div>
  );
}

export default function CompaniesPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Companies</h1>
        <p className="text-muted-foreground text-sm">Browse and search companies. Open a row to view details and enrich.</p>
      </div>
      <Suspense fallback={<CompaniesTableFallback />}>
        <CompaniesTable companies={companies} />
      </Suspense>
    </div>
  );
}
