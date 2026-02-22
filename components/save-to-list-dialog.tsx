"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { CompanyList } from "@/types";

interface SaveToListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lists: CompanyList[];
  companyId: string;
  onSelect: (listId: string) => void;
}

export function SaveToListDialog({
  open,
  onOpenChange,
  lists,
  companyId,
  onSelect,
}: SaveToListDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save to list</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          {lists.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No lists yet. Create one from the Lists page.
            </p>
          ) : (
            lists.map((list) => {
              const alreadyInList = list.companyIds.includes(companyId);
              return (
                <Button
                  key={list.id}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => onSelect(list.id)}
                  disabled={alreadyInList}
                >
                  {list.name}
                  {alreadyInList && " (already in list)"}
                </Button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
