import { ListsView } from "@/components/lists-view";

export default function ListsPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Lists</h1>
        <p className="text-muted-foreground text-sm">Create lists, add companies, and export as CSV or JSON.</p>
      </div>
      <ListsView />
    </div>
  );
}
"use client";
import React, { useEffect, useState } from "react";

// Types
type List = {
  id: string;
  name: string;
  companyIds: string[];
};

const LOCAL_STORAGE_KEY = "vc_lists";

// Utils
function loadListsFromStorage(): List[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as List[];
  } catch {
    return [];
  }
}
function saveListsToStorage(lists: List[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(lists));
}
function generateId() {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 10)
  );
}

// Main Lists Feature Component
function ListsLocalStorageManager() {
  // State
  const [lists, setLists] = useState<List[]>([]);
  const [newListName, setNewListName] = useState("");
  const [addCompanyListId, setAddCompanyListId] = useState<string>("");
  const [addCompanyId, setAddCompanyId] = useState<string>("");

  // Initial load
  useEffect(() => {
    setLists(loadListsFromStorage());
  }, []);

  // Whenever lists change, save to localStorage
  useEffect(() => {
    saveListsToStorage(lists);
  }, [lists]);

  // Handlers
  function handleAddList(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    const newList: List = {
      id: generateId(),
      name: trimmed,
      companyIds: [],
    };
    setLists((prev) => [newList, ...prev]);
    setNewListName("");
  }
  function handleDeleteList(id: string) {
    setLists((prev) => prev.filter((list) => list.id !== id));
  }
  function handleAddCompany(e: React.FormEvent) {
    e.preventDefault();
    const listId = addCompanyListId;
    const companyId = addCompanyId.trim();
    if (!listId || !companyId) return;
    setLists((prev) =>
      prev.map((list) =>
        list.id === listId && !list.companyIds.includes(companyId)
          ? { ...list, companyIds: [...list.companyIds, companyId] }
          : list
      )
    );
    setAddCompanyListId("");
    setAddCompanyId("");
  }
  function handleRemoveCompany(listId: string, companyId: string) {
    setLists((prev) =>
      prev.map((list) =>
        list.id === listId
          ? {
              ...list,
              companyIds: list.companyIds.filter((id) => id !== companyId),
            }
          : list
      )
    );
  }

  return (
    <div className="max-w-xl space-y-8 mx-auto p-4">
      <form
        className="flex items-center gap-2"
        onSubmit={handleAddList}
        aria-label="Create list"
      >
        <input
          type="text"
          className="input input-bordered p-2 border rounded w-full"
          placeholder="New list name"
          value={newListName}
          onChange={(e) => setNewListName(e.target.value)}
        />
        <button
          type="submit"
          className="btn px-4 py-2 bg-primary text-white rounded"
        >
          Add List
        </button>
      </form>

      {lists.length === 0 && (
        <div className="text-center text-muted-foreground">
          No lists yet. Create one to get started!
        </div>
      )}

      <ul className="space-y-6">
        {lists.map((list) => (
          <li
            key={list.id}
            className="border rounded p-4 bg-white shadow-sm relative"
          >
            <div className="flex justify-between items-center mb-2">
              <div className="font-semibold text-lg">{list.name}</div>
              <button
                onClick={() => handleDeleteList(list.id)}
                title="Delete list"
                className="text-red-500 hover:underline text-sm"
              >
                Delete
              </button>
            </div>
            <div>
              <strong>Companies:</strong>
              <ul className="mt-1 mb-2 ml-4 list-disc">
                {list.companyIds.length === 0 && (
                  <li className="text-muted-foreground text-sm">
                    No companies yet.
                  </li>
                )}
                {list.companyIds.map((cid) => (
                  <li key={cid} className="flex items-center gap-2">
                    <span>{cid}</span>
                    <button
                      className="text-xs text-red-400 hover:underline"
                      onClick={() => handleRemoveCompany(list.id, cid)}
                      title="Remove from list"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {/* Add company to this list */}
            <form
              onSubmit={(e) => {
                setAddCompanyListId(list.id);
                handleAddCompany(e);
              }}
              className="flex gap-2 mt-2"
              aria-label={`Add company to ${list.name}`}
            >
              <input
                type="text"
                className="input input-bordered p-1 border rounded text-sm"
                placeholder="Company ID"
                value={addCompanyListId === list.id ? addCompanyId : ""}
                onChange={(e) => {
                  setAddCompanyListId(list.id);
                  setAddCompanyId(e.target.value);
                }}
              />
              <button
                type="submit"
                className="btn px-2 py-1 text-xs bg-muted text-black border rounded"
              >
                Add Company
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Show below the main ListsView component for now.
export function ListsFeatureLocalStorage() {
  return (
    <div className="mt-6">
      <h2 className="font-semibold text-lg mb-2">Manage Lists (Local Storage Demo)</h2>
      <ListsLocalStorageManager />
    </div>
  );
}