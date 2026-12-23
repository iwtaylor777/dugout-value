"use client";

import type { ReactNode } from "react";
import {
  getPaginationPages,
  PAGE_SIZE_OPTIONS,
  type PageSizeOption,
} from "../../lib/leaderboard-pagination.mjs";

export function PageSizeSelector({
  pageSize,
  onChange,
  label = "Results per page",
}: {
  pageSize: PageSizeOption;
  onChange: (size: PageSizeOption) => void;
  label?: string;
}) {
  return (
    <div className="per-page-control">
      <span className="per-page-label">Per page</span>
      <div className="per-page-group" role="group" aria-label={label}>
        {PAGE_SIZE_OPTIONS.map((size) => (
          <button
            key={size}
            type="button"
            aria-pressed={pageSize === size}
            onClick={() => onChange(size)}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  ariaLabel = "Pagination",
  rightSlot,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  ariaLabel?: string;
  rightSlot?: ReactNode;
}) {
  const tokens = getPaginationPages(currentPage, totalPages);

  return (
    <footer className="pagination-footer">
      <div className="pagination-page-indicator">
        Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
      </div>
      <nav aria-label={ariaLabel} className="pagination-nav">
        <button
          type="button"
          className="pagination-button pagination-step"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        >
          Previous
        </button>
        {tokens.map((token, index) =>
          token === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              className="pagination-ellipsis"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              className={`pagination-button${token === currentPage ? " is-current" : ""}`}
              aria-current={token === currentPage ? "page" : undefined}
              onClick={() => onPageChange(token)}
            >
              {token}
            </button>
          ),
        )}
        <button
          type="button"
          className="pagination-button pagination-step"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        >
          Next
        </button>
      </nav>
      {rightSlot && <div className="pagination-pool-links">{rightSlot}</div>}
    </footer>
  );
}
