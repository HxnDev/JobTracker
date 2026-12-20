import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Job } from '@jobtracker/shared';
import { useMemo } from 'react';
import { useJobFilters } from '@/context/JobFiltersContext';
import { makeClient } from '@/lib/sheets';

function useSheet() {
  const { sheet } = useJobFilters();
  return useMemo(() => ({ sheetsClient: makeClient(sheet), queryKey: ['jobs', sheet] }), [sheet]);
}

export function useJobs(enabled = true) {
  const { sheetsClient, queryKey } = useSheet();
  return useQuery({
    queryKey,
    queryFn: () => sheetsClient.fetchJobs(),
    enabled,
    staleTime: 60_000,
  });
}

export function useSaveJob() {
  const { sheetsClient, queryKey } = useSheet();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (job: Job) =>
      job.rowNumber ? sheetsClient.updateJob(job) : sheetsClient.addJob(job),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
}

export function useDeleteJob() {
  const { sheetsClient, queryKey } = useSheet();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (job: Job) => sheetsClient.deleteJob(job),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
}
