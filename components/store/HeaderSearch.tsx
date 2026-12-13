"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close search" : "Search"}
        aria-expanded={open}
        aria-controls="header-search"
        className="inline-flex size-10 items-center justify-center rounded-md transition-colors duration-150 hover:bg-subtle"
      >
        {open ? <X className="size-5" strokeWidth={1.5} /> : <Search className="size-5" strokeWidth={1.5} />}
      </button>
      {open ? (
        <div id="header-search" className="absolute inset-x-0 top-full border-b border-border bg-white animate-fade-in">
          <form action="/products" method="get" role="search" className="container-page flex gap-2 py-3" onSubmit={() => setOpen(false)}>
            <label htmlFor="header-search-input" className="sr-only">
              Search products
            </label>
            <Input
              ref={inputRef}
              id="header-search-input"
              name="q"
              type="search"
              placeholder="Search keyboards, keycaps, switches"
              onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
            />
            <Button type="submit">Search</Button>
          </form>
        </div>
      ) : null}
    </>
  );
}
