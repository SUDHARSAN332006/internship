/**
 * Job Roles Hook
 * 
 * Custom hook for managing job roles data.
 * Provides CRUD operations for job roles with skill requirements.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { JobRole } from '@/types/ats';
import { useToast } from '@/hooks/use-toast';

export function useJobRoles() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch all job roles
  const {
    data: jobRoles = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['jobRoles'],
    queryFn: async (): Promise<JobRole[]> => {
      const { data, error } = await supabase
        .from('job_roles')
        .select('*')
        .order('title');

      if (error) throw error;
      return data as JobRole[];
    },
  });

  // Fetch single job role
  const getJobRole = async (id: string): Promise<JobRole | null> => {
    const { data, error } = await supabase
      .from('job_roles')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching job role:', error);
      return null;
    }

    return data as JobRole;
  };

  // Update job role skills
  const updateJobRoleMutation = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Pick<JobRole, 'required_skills' | 'optional_skills' | 'min_score_threshold' | 'description'>>;
    }) => {
      const { data, error } = await supabase
        .from('job_roles')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data as JobRole;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobRoles'] });
      toast({
        title: 'Job role updated',
        description: 'The skill requirements have been updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error updating job role',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    jobRoles,
    isLoading,
    error,
    getJobRole,
    updateJobRole: updateJobRoleMutation.mutate,
    isUpdating: updateJobRoleMutation.isPending,
  };
}
