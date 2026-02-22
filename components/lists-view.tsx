"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Download, FileJson } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getLists,
  createList,
  updateList,
  deleteList,
  removeCompanyFromList,
} from "@/lib/storage";
import companiesData from "@/data/companies.json";
import type { CompanyList } from "@/types";
import type { Company } from "@/types";

const companies: Company[] = companiesData as Company[];

function getCompanyById(id: string): Company | undefined {
  return companies.find((c) => c.id === id);
}

function exportListAsCSV(list: CompanyList): string {
  const headers = ["id", "name", "website", "category", "description"];
  const rows = list.companyIds
    .map((id) => getCompanyById(id))
    .filter(Boolean)
    .map((c) =>
      headers.map((h) => {
        const val = (c as Company)[h as keyof Company];
        const s = String(val ?? "");
        return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(",")
    );
  return [headers.join(","), ...rows].join("\n");
}

function exportListAsJSON(list: CompanyList): string {
  const items = list.companyIds
    .map((id) => getCompanyById(id))
    .filter(Boolean);
  return JSON.stringify(items, null, 2);
}

export function ListsView() {
  const [lists, setLists] = useState<CompanyList[]>([]);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const refresh = () => setLists(getLists());

  useEffect(() => {
    refresh();
  }, []);

  const handleCreate = () => {
    const name = newName.trim();
    if (!name) return;
    createList(name);
    setNewName("");
    refresh();
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this list?")) {
      deleteList(id);
      refresh();
    }
  };

  const handleStartEdit = (list: CompanyList) => {
    setEditingId(list.id);
    setEditingName(list.name);
  };

  const handleSaveEdit = () => {
    if (editingId && editingName.trim()) {
      updateList(editingId, { name: editingName.trim() });
      setEditingId(null);
      setEditingName("");
      refresh();
    }
  };

  const handleRemove = (listId: string, companyId: string) => {
    removeCompanyFromList(listId, companyId);
    refresh();
  };

  const handleDownload = (list: CompanyList, format: "csv" | "json") => {
    const content = format === "csv" ? exportListAsCSV(list) : exportListAsJSON(list);
    const blob = new Blob([content], { type: format === "csv" ? "text/csv" : "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${list.name.replace(/\s+/g, "-")}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="New list name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          className="max-w-xs"
        />
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-1" />
          Create list
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lists.map((list) => (
          <Card key={list.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                {editingId === list.id ? (
                  <div className="flex flex-1 gap-1">
                    <Input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="h-8"
                    />
                    <Button size="sm" onClick={handleSaveEdit}>Save</Button>
                  </div>
                ) : (
                  <>
                    <CardTitle className="text-base cursor-pointer" onClick={() => handleStartEdit(list)}>
                      {list.name}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(list.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {list.companyIds.length} companies
              </p>
              <ul className="text-sm space-y-1 max-h-32 overflow-y-auto">
                {list.companyIds.map((id) => {
                  const company = getCompanyById(id);
                  return (
                    <li key={id} className="flex items-center justify-between gap-2">
                      <Link href={`/companies/${id}`} className="truncate hover:underline">
                        {company?.name ?? id}
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0"
                        onClick={() => handleRemove(list.id, id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </li>
                  );
                })}
                {list.companyIds.length === 0 && (
                  <li className="text-muted-foreground">No companies yet</li>
                )}
              </ul>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownload(list, "csv")}
                  disabled={list.companyIds.length === 0}
                >
                  <Download className="h-3 w-3 mr-1" />
                  CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownload(list, "json")}
                  disabled={list.companyIds.length === 0}
                >
                  <FileJson className="h-3 w-3 mr-1" />
                  JSON
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {lists.length === 0 && (
        <p className="text-muted-foreground text-sm">Create your first list above.</p>
      )}
    </div>
  );
}
