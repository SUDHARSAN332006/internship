/**
 * Compare Candidates Page
 * 
 * Side-by-side comparison of multiple candidates for the same job role.
 * Highlights skill overlap, score differences, and best-fit recommendations.
 */

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useJobRoles } from '@/hooks/useJobRoles';
import { useCandidates, CandidateWithRole } from '@/hooks/useCandidates';
import { countExperienceKeywords } from '@/lib/ats-scoring';
import {
  GitCompare,
  Users,
  Star,
  Trophy,
  Target,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CompareCandidates() {
  const { jobRoles } = useJobRoles();
  const { candidates, getCandidatesForComparison } = useCandidates();

  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [roleCandidates, setRoleCandidates] = useState<CandidateWithRole[]>([]);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [isComparing, setIsComparing] = useState(false);

  // Load candidates when role changes
  useEffect(() => {
    if (selectedRoleId) {
      getCandidatesForComparison(selectedRoleId).then(setRoleCandidates);
      setSelectedCandidateIds([]);
      setIsComparing(false);
    } else {
      setRoleCandidates([]);
    }
  }, [selectedRoleId]);

  const selectedCandidates = roleCandidates.filter((c) =>
    selectedCandidateIds.includes(c.id)
  );

  const handleCandidateToggle = (candidateId: string) => {
    setSelectedCandidateIds((prev) => {
      if (prev.includes(candidateId)) {
        return prev.filter((id) => id !== candidateId);
      }
      if (prev.length >= 4) {
        return prev; // Max 4 candidates
      }
      return [...prev, candidateId];
    });
  };

  const handleCompare = () => {
    if (selectedCandidateIds.length >= 2) {
      setIsComparing(true);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    if (score >= 50) return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  };

  const getBestScore = () => Math.max(...selectedCandidates.map((c) => c.ats_score));

  // Calculate skill overlap between candidates
  const getSkillOverlap = () => {
    if (selectedCandidates.length < 2) return [];
    
    const allSkillSets = selectedCandidates.map((c) => new Set(c.matched_skills));
    const firstSet = allSkillSets[0];
    
    return Array.from(firstSet).filter((skill) =>
      allSkillSets.every((set) => set.has(skill))
    );
  };

  // Get unique skills per candidate
  const getUniqueSkills = (candidate: CandidateWithRole) => {
    const otherSkills = new Set(
      selectedCandidates
        .filter((c) => c.id !== candidate.id)
        .flatMap((c) => c.matched_skills)
    );
    return candidate.matched_skills.filter((skill) => !otherSkills.has(skill));
  };

  // Calculate best fit recommendation
  const getBestFit = () => {
    if (selectedCandidates.length === 0) return null;

    return selectedCandidates.reduce((best, current) => {
      const currentScore = current.ats_score;
      const bestScore = best.ats_score;

      // Primary: highest ATS score
      if (currentScore > bestScore) return current;
      if (currentScore < bestScore) return best;

      // Tiebreaker: more matched skills
      if (current.matched_skills.length > best.matched_skills.length) return current;
      if (current.matched_skills.length < best.matched_skills.length) return best;

      // Tiebreaker: more experience keywords
      const currentExp = countExperienceKeywords(current.resume_text);
      const bestExp = countExperienceKeywords(best.resume_text);
      if (currentExp > bestExp) return current;

      return best;
    });
  };

  const skillOverlap = getSkillOverlap();
  const bestFit = getBestFit();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compare Candidates</h1>
          <p className="text-muted-foreground mt-1">
            Side-by-side comparison to identify the best-fit candidates
          </p>
        </div>

        {/* Role selection and candidate picker */}
        {!isComparing && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Select Candidates to Compare
              </CardTitle>
              <CardDescription>
                Choose a job role, then select 2-4 candidates for comparison
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Job Role</Label>
                <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                  <SelectTrigger className="w-full max-w-md">
                    <SelectValue placeholder="Select a job role" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobRoles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedRoleId && (
                <>
                  {roleCandidates.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label>
                          Available Candidates ({roleCandidates.length})
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          {selectedCandidateIds.length} / 4 selected
                        </p>
                      </div>

                      <div className="grid gap-2 max-h-80 overflow-y-auto">
                        {roleCandidates.map((candidate) => (
                          <div
                            key={candidate.id}
                            className={cn(
                              'flex items-center gap-4 p-3 rounded-lg border cursor-pointer transition-colors',
                              selectedCandidateIds.includes(candidate.id)
                                ? 'bg-primary/5 border-primary'
                                : 'hover:bg-muted'
                            )}
                            onClick={() => handleCandidateToggle(candidate.id)}
                          >
                            <Checkbox
                              checked={selectedCandidateIds.includes(candidate.id)}
                              disabled={
                                !selectedCandidateIds.includes(candidate.id) &&
                                selectedCandidateIds.length >= 4
                              }
                            />
                            <div className="flex-1">
                              <p className="font-medium">{candidate.full_name}</p>
                              <p className="text-sm text-muted-foreground">
                                {candidate.matched_skills.length} skills matched
                              </p>
                            </div>
                            <Badge className={getScoreColor(candidate.ats_score)}>
                              {candidate.ats_score}%
                            </Badge>
                            {candidate.is_shortlisted && (
                              <Badge className="bg-green-600">Shortlisted</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No candidates for this role yet</p>
                    </div>
                  )}

                  <Button
                    onClick={handleCompare}
                    disabled={selectedCandidateIds.length < 2}
                    className="w-full max-w-md"
                  >
                    <GitCompare className="mr-2 h-4 w-4" />
                    Compare {selectedCandidateIds.length} Candidates
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Comparison view */}
        {isComparing && selectedCandidates.length >= 2 && (
          <>
            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setIsComparing(false)}>
                ← Back to Selection
              </Button>
              <Badge variant="outline" className="text-lg py-1 px-3">
                {selectedCandidates[0]?.job_role?.title}
              </Badge>
            </div>

            {/* Best fit recommendation */}
            {bestFit && (
              <Card className="border-primary bg-primary/5">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <Trophy className="h-5 w-5" />
                    Best Fit Recommendation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold">{bestFit.full_name}</p>
                      <p className="text-muted-foreground">
                        Score: {bestFit.ats_score}% • {bestFit.matched_skills.length} skills matched
                      </p>
                    </div>
                    <Badge className="bg-primary text-primary-foreground text-lg py-1 px-4">
                      {bestFit.ats_score}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Comparison table */}
            <Card>
              <CardHeader>
                <CardTitle>Score Comparison</CardTitle>
                <CardDescription>
                  Key metrics for each candidate
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Metric</TableHead>
                      {selectedCandidates.map((c) => (
                        <TableHead key={c.id} className="text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-medium">{c.full_name}</span>
                            {c.id === bestFit?.id && (
                              <Star className="h-4 w-4 text-yellow-500 mt-1" />
                            )}
                          </div>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">ATS Score</TableCell>
                      {selectedCandidates.map((c) => (
                        <TableCell key={c.id} className="text-center">
                          <Badge
                            className={cn(
                              'text-sm',
                              getScoreColor(c.ats_score),
                              c.ats_score === getBestScore() && 'ring-2 ring-primary'
                            )}
                          >
                            {c.ats_score}%
                          </Badge>
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Matched Skills</TableCell>
                      {selectedCandidates.map((c) => (
                        <TableCell key={c.id} className="text-center">
                          {c.matched_skills.length} / {c.matched_skills.length + c.missing_skills.length}
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Missing Skills</TableCell>
                      {selectedCandidates.map((c) => (
                        <TableCell key={c.id} className="text-center">
                          {c.missing_skills.length}
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Experience Keywords</TableCell>
                      {selectedCandidates.map((c) => (
                        <TableCell key={c.id} className="text-center">
                          {countExperienceKeywords(c.resume_text)}
                        </TableCell>
                      ))}
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Shortlist Status</TableCell>
                      {selectedCandidates.map((c) => (
                        <TableCell key={c.id} className="text-center">
                          {c.is_shortlisted ? (
                            <Badge className="bg-green-600">Yes</Badge>
                          ) : (
                            <Badge variant="secondary">No</Badge>
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Skill analysis */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Shared skills */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Skill Overlap</CardTitle>
                  <CardDescription>
                    Skills all candidates have in common
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {skillOverlap.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {skillOverlap.map((skill) => (
                        <Badge key={skill} className="bg-blue-100 text-blue-700">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">No common skills found</p>
                  )}
                </CardContent>
              </Card>

              {/* Unique skills per candidate */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Unique Skills</CardTitle>
                  <CardDescription>
                    Skills only one candidate has
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedCandidates.map((candidate) => {
                    const uniqueSkills = getUniqueSkills(candidate);
                    return (
                      <div key={candidate.id}>
                        <p className="text-sm font-medium mb-2">{candidate.full_name}</p>
                        {uniqueSkills.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {uniqueSkills.map((skill) => (
                              <Badge key={skill} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">No unique skills</p>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>

            {/* Individual skill breakdowns */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Skill Breakdown</CardTitle>
                <CardDescription>
                  Complete matched and missing skills for each candidate
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2">
                  {selectedCandidates.map((candidate) => (
                    <div key={candidate.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold">{candidate.full_name}</h4>
                        <Badge className={getScoreColor(candidate.ats_score)}>
                          {candidate.ats_score}%
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <p className="text-xs font-medium text-green-600 mb-1">
                            ✓ Matched ({candidate.matched_skills.length})
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {candidate.matched_skills.map((skill) => (
                              <Badge
                                key={skill}
                                className="bg-green-100 text-green-700 text-xs"
                              >
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-red-600 mb-1">
                            ✗ Missing ({candidate.missing_skills.length})
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {candidate.missing_skills.map((skill) => (
                              <Badge
                                key={skill}
                                variant="outline"
                                className="text-red-600 border-red-200 text-xs"
                              >
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
