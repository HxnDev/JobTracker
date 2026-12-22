import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Job } from '@jobtracker/shared';
import { useMemo } from 'react';
import { useJobFilters } from '@/context/JobFiltersContext';
import { makeClient } from '@/lib/sheets';

function useSheet(sourceSheet?: string) {
  const { sheet: selected } = useJobFilters();
  const sheet = sourceSheet ?? selected;
  return useMemo(() => ({ sheetsClient: makeClient(sheet), queryKey: ['jobs', sheet] }), [sheet]);
}

export function useJobs(enabled = true, sourceSheet?: string) {
  const { sheetsClient, queryKey } = useSheet(sourceSheet);
  return useQuery({
    queryKey,
    queryFn: () => sheetsClient.fetchJobs(),
    enabled,
    staleTime: 60_000,
  });
}

export function useSaveJob(sourceSheet?: string) {
  const { sheetsClient, queryKey } = useSheet(sourceSheet);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (job: Job) =>
      job.rowNumber ? sheetsClient.updateJob(job) : sheetsClient.addJob(job),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
}

export function useDeleteJob(sourceSheet?: string) {
  const { sheetsClient, queryKey } = useSheet(sourceSheet);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (job: Job) => sheetsClient.deleteJob(job),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
}
