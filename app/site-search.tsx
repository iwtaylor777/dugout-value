"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { groupSearchResults, searchSiteIndex, type SearchItem } from "../lib/site-search.mjs";

type SiteSearchProps = {
  items: SearchItem[];
  variant?: "header" | "inline";
  enableShortcut?: boolean;
  placeholder?: string;
  label?: string;
};

const FALLBACK_OPTION = {
  id: "fallback-projections",
  href: "/tools/projections",
  label: "Search all 1,447 projections",
  sublabel: "Open Player projections tool",
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
}

export function SiteSearch({
  items,
  variant = "header",
  enableShortcut = variant === "header",
  placeholder = "Search players, teams, tools…",
  label = "Search players, teams, or tools",
}: SiteSearchProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const trimmedQuery = query.trim();

  const { groups, flat } = useMemo(() => {
    const matched = searchSiteIndex(items, trimmedQuery, 10);
    return groupSearchResults(matched);
  }, [items, trimmedQuery]);

  const showListbox = open && trimmedQuery.length > 0;
  const hasMatches = flat.length > 0;
  const selectableCount = hasMatches ? flat.length : showListbox ? 1 : 0;
  const clampedActiveIndex = selectableCount > 0 ? Math.min(activeIndex, selectableCount - 1) : -1;

  const activeOptionId =
    showListbox && clampedActiveIndex >= 0
      ? hasMatches
        ? `${baseId}-opt-${clampedActiveIndex}`
        : `${baseId}-opt-fallback`
      : undefined;

  // Outside-click dismissal matching app/tools-navigation.tsx
  useEffect(() => {
    if (!showListbox && !mobileOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [showListbox, mobileOpen]);

  // Global "/" shortcut to focus search input (ignored inside editable fields)
  useEffect(() => {
    if (!enableShortcut) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      event.preventDefault();
      setMobileOpen(true);
      if (inputRef.current && inputRef.current.offsetParent !== null) {
        inputRef.current.focus();
        inputRef.current.select();
      } else {
        requestAnimationFrame(() => {
          inputRef.current?.focus();
          inputRef.current?.select();
        });
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [enableShortcut]);

  const navigateTo = (href: string) => {
    setOpen(false);
    setMobileOpen(false);
    setQuery("");
    setActiveIndex(0);
    router.push(href);
  };

  let flatCursor = 0;

  return (
    <div
      ref={rootRef}
      className={`site-search site-search-${variant}${mobileOpen ? " is-mobile-open" : ""}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      {variant === "header" && (
        <button
          ref={toggleRef}
          type="button"
          className="site-search-toggle"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close search" : "Open search"}
          onClick={() => {
            setMobileOpen((prev) => {
              const next = !prev;
              if (next) {
                requestAnimationFrame(() => inputRef.current?.focus());
              } else {
                setOpen(false);
              }
              return next;
            });
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="m10.7 10.7 3.1 3.1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span>Search</span>
        </button>
      )}

      <div className="site-search-field">
        <svg className="site-search-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="m10.7 10.7 3.1 3.1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          className="site-search-input"
          value={query}
          placeholder={placeholder}
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={showListbox}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          autoComplete="off"
          spellCheck={false}
          onFocus={() => {
            if (trimmedQuery.length > 0) setOpen(true);
          }}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setActiveIndex(0);
            setOpen(next.trim().length > 0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              if (!showListbox && trimmedQuery.length > 0) {
                event.preventDefault();
                setOpen(true);
                setActiveIndex(0);
                return;
              }
              if (selectableCount > 0) {
                event.preventDefault();
                setActiveIndex((prev) => (prev + 1) % selectableCount);
              }
            } else if (event.key === "ArrowUp") {
              if (showListbox && selectableCount > 0) {
                event.preventDefault();
                setActiveIndex((prev) => (prev - 1 + selectableCount) % selectableCount);
              }
            } else if (event.key === "Enter") {
              if (showListbox && clampedActiveIndex >= 0) {
                event.preventDefault();
                if (hasMatches) {
                  const selected = flat[clampedActiveIndex];
                  if (selected) navigateTo(selected.href);
                } else {
                  navigateTo(FALLBACK_OPTION.href);
                }
              }
            } else if (event.key === "Escape") {
              if (showListbox) {
                event.preventDefault();
                setOpen(false);
              } else if (variant === "header" && mobileOpen) {
                event.preventDefault();
                setMobileOpen(false);
                toggleRef.current?.focus();
              }
            }
          }}
        />
        {query.length > 0 ? (
          <button
            type="button"
            className="site-search-clear"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setOpen(false);
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
          >
            ×
          </button>
        ) : enableShortcut ? (
          <kbd className="site-search-kbd" aria-hidden="true">/</kbd>
        ) : null}

        <div
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className="site-search-listbox"
          hidden={!showListbox}
        >
          {hasMatches ? (
            groups.map((group) => {
              const groupHeadingId = `${baseId}-group-${group.kind}`;
              return (
                <div key={group.kind} role="group" aria-labelledby={groupHeadingId} className="site-search-group">
                  <p id={groupHeadingId} className="site-search-group-label">{group.label}</p>
                  {group.items.map((item) => {
                    const optionIndex = flatCursor;
                    flatCursor += 1;
                    const isActive = optionIndex === clampedActiveIndex;
                    return (
                      <Link
                        key={item.id}
                        id={`${baseId}-opt-${optionIndex}`}
                        role="option"
                        aria-selected={isActive}
                        href={item.href}
                        className={`site-search-option${isActive ? " is-active" : ""}`}
                        onMouseEnter={() => setActiveIndex(optionIndex)}
                        onClick={() => {
                          setOpen(false);
                          setMobileOpen(false);
                          setQuery("");
                          setActiveIndex(0);
                        }}
                      >
                        <span className="site-search-option-label">{item.label}</span>
                        {item.sublabel && <span className="site-search-option-sub">{item.sublabel}</span>}
                      </Link>
                    );
                  })}
                </div>
              );
            })
          ) : showListbox ? (
            <div className="site-search-empty">
              <p>No match for “{trimmedQuery}” in the top 150 players, teams, or tools.</p>
              <Link
                id={`${baseId}-opt-fallback`}
                role="option"
                aria-selected={clampedActiveIndex === 0}
                href={FALLBACK_OPTION.href}
                className={`site-search-option site-search-fallback${clampedActiveIndex === 0 ? " is-active" : ""}`}
                onMouseEnter={() => setActiveIndex(0)}
                onClick={() => {
                  setOpen(false);
                  setMobileOpen(false);
                  setQuery("");
                  setActiveIndex(0);
                }}
              >
                <span className="site-search-option-label">{FALLBACK_OPTION.label} →</span>
                <span className="site-search-option-sub">{FALLBACK_OPTION.sublabel}</span>
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
