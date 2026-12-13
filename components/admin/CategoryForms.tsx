"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createCategoryAction, deleteCategoryAction, renameCategoryAction, type ActionResult } from "@/app/admin/actions";

function useResultToast(state: ActionResult | null, success: string, onOk?: () => void) {
  const seen = useRef<ActionResult | null>(null);
  useEffect(() => {
    if (!state || seen.current === state) return;
    seen.current = state;
    if (state.ok) {
      toast(success);
      onOk?.();
    } else toast(state.error);
  }, [state, success, onOk]);
}

export function CreateCategoryForm() {
  const [state, action, pending] = useActionState(createCategoryAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  useResultToast(state, "Category created", () => formRef.current?.reset());
  return (
    <form ref={formRef} action={action} className="flex flex-wrap items-end gap-2">
      <div className="min-w-0 flex-1 space-y-1.5 sm:max-w-xs">
        <label htmlFor="new-category" className="block text-xs text-muted">
          New category
        </label>
        <Input id="new-category" name="name" placeholder="Name" required maxLength={40} />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding" : "Add category"}
      </Button>
    </form>
  );
}

export function CategoryRow({ id, name, slug, productCount }: { id: string; name: string; slug: string; productCount: number }) {
  const [editing, setEditing] = useState(false);
  const [renameState, renameAction, renaming] = useActionState(renameCategoryAction, null);
  const [deleteState, deleteAction, deleting] = useActionState(deleteCategoryAction, null);
  useResultToast(renameState, "Category renamed", () => setEditing(false));
  useResultToast(deleteState, "Category deleted");

  return (
    <li className="flex min-h-14 flex-wrap items-center gap-3 px-4 py-2">
      {editing ? (
        <form action={renameAction} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <label htmlFor={`rename-${id}`} className="sr-only">
            Rename {name}
          </label>
          <Input id={`rename-${id}`} name="name" defaultValue={name} required maxLength={40} autoFocus className="min-w-0 flex-1 sm:max-w-xs" />
          <Button type="submit" size="sm" disabled={renaming}>
            Save
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{name}</p>
            <p className="text-xs text-muted">
              <span className="font-mono">{slug}</span> · {productCount} {productCount === 1 ? "product" : "products"}
            </p>
          </div>
          <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(true)}>
            Rename
          </Button>
          <form action={deleteAction}>
            <input type="hidden" name="id" value={id} />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              className="text-danger"
              disabled={deleting || productCount > 0}
              title={productCount > 0 ? "Move or remove its products first" : undefined}
              aria-label={`Delete ${name}`}
            >
              Delete
            </Button>
          </form>
        </>
      )}
    </li>
  );
}
