import { createContext, useContext, useMemo, useState } from 'react';

import { SHEET_NAME } from '@/lib/config';
import { FilterChips } from '@/components/FilterChips';

export function SheetSwitch() {
  const { sheet, switchSheet } = useJobFilters();
  return (
    <FilterChips options={['International']} allLabel={SHEET_NAME}
      value={sheet === SHEET_NAME ? '' : sheet}
      onChange={(value) => switchSheet(value || SHEET_NAME)} />
  );
}

export interface JobFilters {
  stage: string;
  status: string;
  month: string;
  location: string;
  jobSite: string;
}

type FilterKey = keyof JobFilters;

interface JobFiltersContextValue {
  sheet: string;
  switchSheet: (name: string) => void;
  filters: JobFilters;
  setFilter: (key: FilterKey, value: string) => void;
  clearFilters: () => void;
}

const EMPTY_FILTERS: JobFilters = {
  stage: '',
  status: '',
  month: '',
  location: '',
  jobSite: '',
};

const JobFiltersContext = createContext<JobFiltersContextValue | null>(null);

export function JobFiltersProvider({ children }: { children: React.ReactNode }) {
  const [sheet, setSheet] = useState(SHEET_NAME);
  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
  const value = useMemo(
    () => ({
      sheet,
      switchSheet: (name: string) => {
        if (name === sheet) return;
        setSheet(name);
        setFilters(EMPTY_FILTERS);
      },
      filters,
      setFilter: (key: FilterKey, filterValue: string) =>
        setFilters((current) => ({ ...current, [key]: filterValue })),
      clearFilters: () => setFilters(EMPTY_FILTERS),
    }),
    [filters, sheet]
  );

  return (
    <JobFiltersContext.Provider value={value}>
      {children}
    </JobFiltersContext.Provider>
  );
}

export function useJobFilters() {
  const context = useContext(JobFiltersContext);
  if (!context) {
    throw new Error('useJobFilters must be used inside JobFiltersProvider');
  }
  return context;
}
