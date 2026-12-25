"use client";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { getGlossaryEntry } from "../lib/glossary.mjs";

const CLOSE_EVENT = "dugout-term-hint-open";

export type TermHintProps = {
  /** Key in lib/glossary.mjs */
  term?: string;
  /** Visible trigger label (defaults to term) */
  label?: ReactNode;
  /** Optional custom heading inside the popover */
  title?: string;
  /** Optional custom plain-language definition (overrides glossary lookup) */
  definition?: string;
  /** Visual trigger variant */
  variant?: "inline" | "tag" | "icon";
  /** Extra classes on the trigger button */
  className?: string;
  /** Accessible name override for the trigger button */
  ariaLabel?: string;
};

type Coords = {
  top: number;
  left: number;
  arrowLeft: number;
  placement: "bottom" | "top";
};

export function TermHint({
  term,
  label,
  title,
  definition,
  variant = "inline",
  className,
  ariaLabel,
}: TermHintProps) {
  const entry = term ? getGlossaryEntry(term) : null;
  const resolvedTitle = title ?? entry?.title ?? term ?? "";
  const resolvedDefinition = definition ?? entry?.definition ?? "";
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<Coords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const titleId = `${id}-title`;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const popWidth = popoverRef.current?.offsetWidth || Math.min(288, vw - margin * 2);
    const popHeight = popoverRef.current?.offsetHeight || 110;
    const gap = 8;

    const triggerCenter = rect.left + rect.width / 2;
    const rawLeft = triggerCenter - Math.min(48, popWidth * 0.25);
    const clampedLeft = Math.max(margin, Math.min(rawLeft, vw - popWidth - margin));
    const arrowLeft = Math.max(14, Math.min(triggerCenter - clampedLeft, popWidth - 14));

    const spaceBelow = vh - rect.bottom;
    const spaceAbove = rect.top;
    const placement: "bottom" | "top" =
      spaceBelow < popHeight + gap + margin && spaceAbove > spaceBelow ? "top" : "bottom";
    const top =
      placement === "bottom"
        ? Math.min(vh - popHeight - margin, rect.bottom + gap)
        : Math.max(margin, rect.top - popHeight - gap);

    setCoords({ top, left: clampedLeft, arrowLeft, placement });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(raf);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onOtherOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) setOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScrollOrResize = () => updatePosition();

    window.addEventListener(CLOSE_EVENT, onOtherOpen);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener(CLOSE_EVENT, onOtherOpen);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, id, updatePosition]);

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        window.dispatchEvent(new CustomEvent(CLOSE_EVENT, { detail: id }));
      }
      return next;
    });
  };

  const triggerClass = [
    "term-hint-trigger",
    variant === "tag" ? "term-hint-tag" : variant === "icon" ? "term-hint-icon" : "term-hint-inline",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const defaultAriaLabel =
    ariaLabel ??
    (variant === "icon"
      ? `Define ${resolvedTitle || term || "term"}`
      : undefined);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClass}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-haspopup="dialog"
        aria-label={defaultAriaLabel}
        data-term-hint={term ?? resolvedTitle}
        onClick={toggle}
      >
        {variant === "icon" ? (
          <span className="term-hint-badge" aria-hidden="true">?</span>
        ) : variant === "tag" ? (
          <>
            <span>{label ?? term}</span>
            <span className="term-hint-tag-mark" aria-hidden="true">?</span>
          </>
        ) : (
          <>
            <span className="term-hint-label">{label ?? term}</span>
            <span className="term-hint-badge" aria-hidden="true">?</span>
          </>
        )}
      </button>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            id={id}
            role="dialog"
            aria-labelledby={titleId}
            className="term-hint-popover"
            data-placement={coords?.placement ?? "bottom"}
            style={
              coords
                ? { top: `${coords.top}px`, left: `${coords.left}px` }
                : { top: "-9999px", left: "-9999px", visibility: "hidden" }
            }
          >
            <span
              className="term-hint-caret"
              aria-hidden="true"
              style={coords ? { left: `${coords.arrowLeft}px` } : undefined}
            />
            <p className="term-hint-body">
              <strong id={titleId} className="term-hint-title">
                {resolvedTitle}:
              </strong>{" "}
              {resolvedDefinition}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}
