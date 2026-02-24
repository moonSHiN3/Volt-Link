import { ChevronLeft, ChevronRight } from 'lucide-react';

interface VehiclePaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function VehiclePagination({ currentPage, totalPages, onPageChange }: VehiclePaginationProps) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex items-center justify-center gap-2 mt-8" data-testid="section-vm-pagination">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="btn-secondary px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Previous page"
        data-testid="button-prev-page"
      >
        <ChevronLeft className="w-4 h-4" />
        Previous
      </button>

      <div className="flex items-center gap-1">
        {pages.map(page => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={`
              px-4 py-2 rounded-lg font-semibold transition-all
              ${page === currentPage
                ? 'text-black dark:text-black'
                : 'hover:bg-black/10 dark:hover:bg-white/10'
              }
            `}
            style={page === currentPage ? {
              backgroundImage: 'linear-gradient(135deg, #04eaaa 0%, #10a6de 100%)',
            } : {}}
            data-testid={`button-page-${page}`}
          >
            {page}
          </button>
        ))}
      </div>

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="btn-secondary px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Next page"
        data-testid="button-next-page"
      >
        Next
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
