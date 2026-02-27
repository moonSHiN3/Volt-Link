import { useState, useRef, useEffect } from 'react';
import { Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FilterDropdownProps {
  activeFilter: 'all' | 'critical' | 'low' | 'healthy';
  onFilterChange: (filter: 'all' | 'critical' | 'low' | 'healthy') => void;
  counts: {
    all: number;
    critical: number;
    low: number;
    healthy: number;
  };
  iconOnly?: boolean;
  className?: string;
}

export function FilterDropdown({ activeFilter, onFilterChange, counts, iconOnly, className }: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filters = [
    { id: 'all', label: 'All', count: counts.all, color: null },
    { id: 'critical', label: 'Critical', count: counts.critical, color: '#ef4444' },
    { id: 'low', label: 'Low', count: counts.low, color: '#f97316' },
    { id: 'healthy', label: 'Healthy', count: counts.healthy, color: '#04eaaa' },
  ] as const;

  return (
    <div className="relative" ref={dropdownRef}>
      {iconOnly ? (
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className={`relative ${className || ''}`}
          data-testid="button-filter"
        >
          <Filter className="h-4 w-4" />
          {activeFilter !== 'all' && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-eco-green-500" />
          )}
        </Button>
      ) : (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`btn-secondary flex items-center gap-2 ${className || ''}`}
          data-testid="button-filter"
        >
          <Filter className="w-4 h-4" />
          Filter
          {activeFilter !== 'all' && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-black/10 dark:bg-white/10">
              1
            </span>
          )}
        </button>
      )}

      {isOpen && (
        <div className="absolute top-full mt-2 right-0 w-64 rounded-lg overflow-hidden z-[1000]">
          <div className="card-with-corners p-4">
            <div className="corner-accents" />

            <h4 className="text-sm font-bold mb-3">Filter by Battery Status</h4>

            <div className="space-y-2">
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => {
                    onFilterChange(filter.id);
                    setIsOpen(false);
                  }}
                  className={`
                    w-full flex items-center justify-between px-3 py-2.5 rounded-lg
                    transition-all duration-200 text-left
                    ${activeFilter === filter.id
                      ? 'bg-black/10 dark:bg-white/10'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }
                  `}
                  data-testid={`button-filter-${filter.id}`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      checked={activeFilter === filter.id}
                      onChange={() => {}}
                      className="w-4 h-4"
                      style={{ accentColor: filter.color || '#04eaaa' }}
                    />
                    <span className="font-medium text-sm">{filter.label}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {filter.count}
                    </span>
                    {filter.color && (
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: filter.color }}
                      />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
