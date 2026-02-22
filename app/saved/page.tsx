import { SavedSearchesView } from "@/components/saved-searches-view";

export default function SavedPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Saved Searches</h1>
        <p className="text-muted-foreground text-sm">Searches are saved in your browser (localStorage).</p>
      </div>
      <SavedSearchesView />
    </div>
  );
}
