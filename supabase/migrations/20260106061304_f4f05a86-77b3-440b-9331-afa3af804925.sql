-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'hr_manager', 'recruiter');

-- Create user_roles table for role-based access control
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'recruiter',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check user roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create profiles table for user information
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT,
    email TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create job_roles table with predefined corporate roles
CREATE TABLE public.job_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL UNIQUE,
    description TEXT,
    required_skills TEXT[] NOT NULL DEFAULT '{}',
    optional_skills TEXT[] DEFAULT '{}',
    min_score_threshold INTEGER NOT NULL DEFAULT 70,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on job_roles
ALTER TABLE public.job_roles ENABLE ROW LEVEL SECURITY;

-- Create candidates table
CREATE TABLE public.candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    job_role_id UUID REFERENCES public.job_roles(id) ON DELETE SET NULL,
    resume_text TEXT NOT NULL,
    resume_file_name TEXT,
    matched_skills TEXT[] DEFAULT '{}',
    missing_skills TEXT[] DEFAULT '{}',
    ats_score INTEGER NOT NULL DEFAULT 0,
    is_shortlisted BOOLEAN NOT NULL DEFAULT false,
    notes TEXT,
    uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    evaluated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on candidates
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;

-- Create comparison_sessions table
CREATE TABLE public.comparison_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT,
    job_role_id UUID REFERENCES public.job_roles(id) ON DELETE SET NULL,
    candidate_ids UUID[] NOT NULL DEFAULT '{}',
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on comparison_sessions
ALTER TABLE public.comparison_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins and HR managers can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr_manager'));

-- RLS Policies for job_roles
CREATE POLICY "Authenticated users can view job roles"
ON public.job_roles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins and HR managers can manage job roles"
ON public.job_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr_manager'));

-- RLS Policies for candidates
CREATE POLICY "Authenticated users can view candidates"
ON public.candidates FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert candidates"
ON public.candidates FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Admins and HR managers can update candidates"
ON public.candidates FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'hr_manager'));

CREATE POLICY "Recruiters can update their own uploaded candidates"
ON public.candidates FOR UPDATE
TO authenticated
USING (uploaded_by = auth.uid());

CREATE POLICY "Admins can delete candidates"
ON public.candidates FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for comparison_sessions
CREATE POLICY "Authenticated users can view comparison sessions"
ON public.comparison_sessions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can create comparison sessions"
ON public.comparison_sessions FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Users can delete their own comparison sessions"
ON public.comparison_sessions FOR DELETE
TO authenticated
USING (created_by = auth.uid());

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Create profile
    INSERT INTO public.profiles (user_id, full_name, email)
    VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name', NEW.email);
    
    -- Assign default recruiter role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'recruiter');
    
    RETURN NEW;
END;
$$;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_job_roles_updated_at
    BEFORE UPDATE ON public.job_roles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_candidates_updated_at
    BEFORE UPDATE ON public.candidates
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert predefined job roles with skills
INSERT INTO public.job_roles (title, description, required_skills, optional_skills) VALUES
('UI/UX Designer', 'Design user interfaces and experiences for web and mobile applications', 
 ARRAY['Figma', 'Adobe XD', 'Wireframing', 'Prototyping', 'User Research', 'Design Systems', 'Interaction Design', 'Visual Design', 'Usability Testing', 'Sketch'],
 ARRAY['HTML', 'CSS', 'Motion Design', 'Illustration']),

('Software Developer', 'Develop and maintain software applications using modern technologies',
 ARRAY['JavaScript', 'Python', 'React', 'Git', 'REST API', 'SQL', 'TypeScript', 'Node.js', 'Testing', 'Agile'],
 ARRAY['Docker', 'AWS', 'CI/CD', 'GraphQL']),

('Data Analyst', 'Analyze data to provide actionable business insights',
 ARRAY['Excel', 'SQL', 'Tableau', 'Power BI', 'Statistical Analysis', 'Data Visualization', 'Python', 'R', 'ETL', 'Reporting'],
 ARRAY['Machine Learning', 'Google Analytics', 'Looker']),

('Data Scientist', 'Apply machine learning and statistical methods to solve complex problems',
 ARRAY['Python', 'R', 'Machine Learning', 'TensorFlow', 'Statistics', 'Deep Learning', 'NLP', 'Data Mining', 'SQL', 'Pandas'],
 ARRAY['PyTorch', 'Spark', 'Keras', 'Computer Vision']),

('Digital Marketer', 'Plan and execute digital marketing campaigns across channels',
 ARRAY['SEO', 'Google Analytics', 'Social Media Marketing', 'Content Marketing', 'Email Marketing', 'PPC', 'Google Ads', 'Facebook Ads', 'Marketing Automation', 'Copywriting'],
 ARRAY['HubSpot', 'Mailchimp', 'A/B Testing', 'CRM']),

('HR Executive', 'Manage human resources operations and employee relations',
 ARRAY['Recruitment', 'Employee Relations', 'HRIS', 'Compliance', 'Onboarding', 'Performance Management', 'Benefits Administration', 'Labor Law', 'Training', 'Payroll'],
 ARRAY['SAP HR', 'Workday', 'Conflict Resolution']),

('Business Analyst', 'Bridge business needs and technical solutions through requirements analysis',
 ARRAY['Requirements Gathering', 'Process Mapping', 'Jira', 'Agile', 'SQL', 'Documentation', 'Stakeholder Management', 'Data Analysis', 'User Stories', 'UAT'],
 ARRAY['Confluence', 'Visio', 'Power BI', 'Scrum']),

('Project Manager', 'Lead project teams to deliver projects on time and within budget',
 ARRAY['Agile', 'Scrum', 'MS Project', 'Risk Management', 'Budgeting', 'Stakeholder Management', 'Resource Planning', 'Communication', 'PMP', 'Kanban'],
 ARRAY['Jira', 'Asana', 'Prince2', 'Lean']);