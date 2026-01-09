/**
 * Candidates Hook
 * 
 * Custom hook for managing candidate data.
 * Provides CRUD operations and filtering for candidates.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Candidate, JobRole } from '@/types/ats';
import { useToast } from '@/hooks/use-toast';

export interface CandidateFilters {
  jobRoleId?: string;
  scoreRange?: { min: number; max: number };
  isShortlisted?: boolean;
  searchQuery?: string;
  dateRange?: { start: Date; end: Date };
}

export interface CandidateWithRole extends Candidate {
  job_role: JobRole | null;
}

export function useCandidates(filters?: CandidateFilters) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch candidates with optional filters
  const {
    data: candidates = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['candidates', filters],
    queryFn: async (): Promise<CandidateWithRole[]> => {
      let query = supabase
        .from('candidates')
        .select(`
          *,
          job_role:job_roles(*)
        `)
        .order('created_at', { ascending: false });

      // Apply filters
      if (filters?.jobRoleId) {
        query = query.eq('job_role_id', filters.jobRoleId);
      }

      if (filters?.scoreRange) {
        query = query
          .gte('ats_score', filters.scoreRange.min)
          .lte('ats_score', filters.scoreRange.max);
      }

      if (filters?.isShortlisted !== undefined) {
        query = query.eq('is_shortlisted', filters.isShortlisted);
      }

      if (filters?.searchQuery) {
        query = query.or(`full_name.ilike.%${filters.searchQuery}%,email.ilike.%${filters.searchQuery}%`);
      }

      if (filters?.dateRange) {
        query = query
          .gte('created_at', filters.dateRange.start.toISOString())
          .lte('created_at', filters.dateRange.end.toISOString());
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as CandidateWithRole[];
    },
  });

  // Add new candidate
  const addCandidateMutation = useMutation({
    mutationFn: async (candidate: Omit<Candidate, 'id' | 'created_at' | 'updated_at' | 'job_role'>) => {
      const { data, error } = await supabase
        .from('candidates')
        .insert(candidate)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
    },
    onError: (error) => {
      toast({
        title: 'Error adding candidate',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Update candidate
  const updateCandidateMutation = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Candidate>;
    }) => {
      const { data, error } = await supabase
        .from('candidates')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      toast({
        title: 'Candidate updated',
        description: 'The candidate record has been updated.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error updating candidate',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Delete candidate
  const deleteCandidateMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('candidates')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      toast({
        title: 'Candidate deleted',
        description: 'The candidate has been removed.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error deleting candidate',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Get candidates for comparison (same job role)
  const getCandidatesForComparison = async (jobRoleId: string): Promise<CandidateWithRole[]> => {
    const { data, error } = await supabase
      .from('candidates')
      .select(`
        *,
        job_role:job_roles(*)
      `)
      .eq('job_role_id', jobRoleId)
      .order('ats_score', { ascending: false });

    if (error) throw error;
    return data as CandidateWithRole[];
  };

  return {
    candidates,
    isLoading,
    error,
    refetch,
    addCandidate: addCandidateMutation.mutateAsync,
    updateCandidate: updateCandidateMutation.mutate,
    deleteCandidate: deleteCandidateMutation.mutate,
    getCandidatesForComparison,
    isAdding: addCandidateMutation.isPending,
    isUpdating: updateCandidateMutation.isPending,
    isDeleting: deleteCandidateMutation.isPending,
  };
}
