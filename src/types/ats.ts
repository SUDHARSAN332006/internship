/**
 * ATS System Type Definitions
 * These types define the core data structures used throughout the ATS application.
 * Designed for clarity and academic evaluation.
 */

// User role types matching database enum
export type AppRole = 'admin' | 'hr_manager' | 'recruiter';

// User profile information
export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

// User role assignment
export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

// Job role with skill requirements
export interface JobRole {
  id: string;
  title: string;
  description: string | null;
  required_skills: string[];
  optional_skills: string[];
  min_score_threshold: number;
  created_at: string;
  updated_at: string;
}

// Candidate evaluation record
export interface Candidate {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  job_role_id: string | null;
  resume_text: string;
  resume_file_name: string | null;
  matched_skills: string[];
  missing_skills: string[];
  ats_score: number;
  is_shortlisted: boolean;
  notes: string | null;
  uploaded_by: string | null;
  evaluated_at: string;
  created_at: string;
  updated_at: string;
  // Joined data
  job_role?: JobRole;
}

// Comparison session for side-by-side analysis
export interface ComparisonSession {
  id: string;
  title: string | null;
  job_role_id: string | null;
  candidate_ids: string[];
  created_by: string | null;
  created_at: string;
}

// Resume processing result
export interface ResumeParseResult {
  text: string;
  fileName: string;
  extractedName?: string;
  extractedEmail?: string;
  extractedPhone?: string;
}

// ATS scoring result with detailed breakdown
export interface ATSScoreResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  isShortlisted: boolean;
}

// Auth context type
export interface AuthContextType {
  user: import('@supabase/supabase-js').User | null;
  session: import('@supabase/supabase-js').Session | null;
  profile: UserProfile | null;
  userRole: AppRole | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  hasRole: (role: AppRole) => boolean;
  canManageRoles: boolean;
  canManageJobRoles: boolean;
  canUploadResumes: boolean;
}
