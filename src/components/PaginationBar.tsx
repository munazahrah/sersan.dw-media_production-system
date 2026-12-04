import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  ariaLabel?: string;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  ariaLabel = 'Pagination',
}) => {
  const safePage = Math.max(1, Math.min(currentPage, Math.max(1, totalPages)));
  const safeTotal = Math.max(1, totalPages);

  return (
    <div className="d-flex justify-content-end mt-3 pt-3 border-top">
      <nav aria-label={ariaLabel}>
        <ul className="pagination pagination-sm mb-0 shadow-xs">
          <li className={`page-item ${safePage <= 1 ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link d-inline-flex align-items-center justify-content-center px-2"
              style={{ minWidth: '32px', height: '32px' }}
              aria-label="Halaman sebelumnya"
              disabled={safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
            >
              <ChevronLeft size={14} />
            </button>
          </li>

          {Array.from({ length: safeTotal }, (_, idx) => idx + 1)
            .filter(
              pageNum =>
                safeTotal <= 7 ||
                pageNum === 1 ||
                pageNum === safeTotal ||
                Math.abs(pageNum - safePage) <= 1
            )
            .map((pageNum, idx, arr) => {
              const prevNum = idx > 0 ? arr[idx - 1] : null;
              return (
                <React.Fragment key={pageNum}>
                  {prevNum !== null && pageNum - prevNum > 1 && (
                    <li className="page-item disabled">
                      <span
                        className="page-link d-inline-flex align-items-center justify-content-center px-2"
                        style={{ minWidth: '32px', height: '32px' }}
                      >
                        ...
                      </span>
                    </li>
                  )}
                  <li className={`page-item ${safePage === pageNum ? 'active' : ''}`}>
                    <button
                      type="button"
                      className="page-link d-inline-flex align-items-center justify-content-center px-2 fw-semibold"
                      style={{ minWidth: '32px', height: '32px' }}
                      onClick={() => onPageChange(pageNum)}
                    >
                      {pageNum}
                    </button>
                  </li>
                </React.Fragment>
              );
            })}

          <li className={`page-item ${safePage >= safeTotal ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link d-inline-flex align-items-center justify-content-center px-2"
              style={{ minWidth: '32px', height: '32px' }}
              aria-label="Halaman berikutnya"
              disabled={safePage >= safeTotal}
              onClick={() => onPageChange(safePage + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
};
