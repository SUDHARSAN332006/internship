/**
 * Dashboard Home Page
 * 
 * Overview page showing key metrics and recent activity.
 * Provides quick access to main ATS functions.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useJobRoles } from '@/hooks/useJobRoles';
import { useCandidates } from '@/hooks/useCandidates';
import { useAuth } from '@/contexts/AuthContext';
import {
  Users,
  UserCheck,
  Briefcase,
  Upload,
  ArrowRight,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { format } from 'date-fns';

export default function Dashboard() {
  const { profile, userRole } = useAuth();
  const { jobRoles } = useJobRoles();
  const { candidates } = useCandidates();

  // Calculate metrics
  const totalCandidates = candidates.length;
  const shortlistedCandidates = candidates.filter((c) => c.is_shortlisted).length;
  const averageScore = candidates.length > 0
    ? Math.round(candidates.reduce((sum, c) => sum + c.ats_score, 0) / candidates.length)
    : 0;

  // Recent candidates (last 5)
  const recentCandidates = candidates.slice(0, 5);

  // Candidates by role
  const candidatesByRole = jobRoles.map((role) => ({
    role,
    count: candidates.filter((c) => c.job_role_id === role.id).length,
    shortlisted: candidates.filter((c) => c.job_role_id === role.id && c.is_shortlisted).length,
  }));

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-600 bg-green-50';
    if (score >= 50) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'User'}!
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's an overview of your recruitment pipeline.
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Candidates</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalCandidates}</div>
              <p className="text-xs text-muted-foreground">
                Across all job roles
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Shortlisted</CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{shortlistedCandidates}</div>
              <p className="text-xs text-muted-foreground">
                Scoring 70% or above
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{averageScore}%</div>
              <p className="text-xs text-muted-foreground">
                Across all evaluations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Roles</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{jobRoles.length}</div>
              <p className="text-xs text-muted-foreground">
                Pre-configured job positions
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Get started with common tasks</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <Button asChild>
              <Link to="/upload">
                <Upload className="mr-2 h-4 w-4" />
                Upload Resumes
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/candidates">
                <Users className="mr-2 h-4 w-4" />
                View Candidates
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/compare">
                Compare Candidates
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent candidates */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Candidates</CardTitle>
                <CardDescription>Latest resume evaluations</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/candidates">
                  View all
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {recentCandidates.length > 0 ? (
                <div className="space-y-4">
                  {recentCandidates.map((candidate) => (
                    <div
                      key={candidate.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{candidate.full_name}</p>
                        <p className="text-sm text-muted-foreground truncate">
                          {candidate.job_role?.title || 'No role assigned'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className={getScoreColor(candidate.ats_score)}
                        >
                          {candidate.ats_score}%
                        </Badge>
                        {candidate.is_shortlisted && (
                          <Badge variant="default" className="bg-green-600">
                            Shortlisted
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No candidates yet</p>
                  <Button variant="link" asChild className="mt-2">
                    <Link to="/upload">Upload your first resume</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Candidates by role */}
          <Card>
            <CardHeader>
              <CardTitle>Candidates by Role</CardTitle>
              <CardDescription>Distribution across job positions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {candidatesByRole
                  .filter((item) => item.count > 0)
                  .sort((a, b) => b.count - a.count)
                  .slice(0, 6)
                  .map((item) => (
                    <div
                      key={item.role.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div>
                        <p className="font-medium">{item.role.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.shortlisted} shortlisted
                        </p>
                      </div>
                      <Badge variant="secondary">{item.count} candidates</Badge>
                    </div>
                  ))}
                {candidatesByRole.every((item) => item.count === 0) && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Briefcase className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No candidates evaluated yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
