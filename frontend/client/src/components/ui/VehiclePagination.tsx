import { ChevronLeft, ChevronRight } from 'lucide-react';

interface VehiclePaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function VehiclePagination({ currentPage, totalPages, onPageChange }: VehiclePaginationProps) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav className="flex items-center justify-center gap-3 mt-8" data-testid="section-vm-pagination" aria-label="Pagination" role="navigation">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        aria-label="Previous page"
        data-testid="button-prev-page"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-1 bg-muted/40 border border-border/40 rounded-lg p-1">
        {pages.map(page => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={`
              min-w-[32px] h-8 px-3 rounded-md text-sm font-semibold transition-all
              ${page === currentPage
                ? 'bg-background text-foreground shadow-sm border border-border/60'
                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
              }
            `}
            aria-current={page === currentPage ? "page" : undefined}
            data-testid={`button-page-${page}`}
          >
            {page}
          </button>
        ))}
      </div>

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        aria-label="Next page"
        data-testid="button-next-page"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}
