/**
 * Candidates List Page
 * 
 * Displays all evaluated candidates with search, filter, and sort options.
 * Allows viewing detailed candidate information and managing shortlist status.
 */

import { useState, useMemo } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useJobRoles } from '@/hooks/useJobRoles';
import { useCandidates, CandidateWithRole } from '@/hooks/useCandidates';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import {
  Search,
  Filter,
  ArrowUpDown,
  Eye,
  UserCheck,
  UserX,
  Trash2,
  ChevronUp,
  ChevronDown,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type SortField = 'full_name' | 'ats_score' | 'created_at';
type SortOrder = 'asc' | 'desc';

export default function Candidates() {
  const { canManageRoles } = useAuth();
  const { jobRoles } = useJobRoles();
  const { candidates, isLoading, updateCandidate, deleteCandidate } = useCandidates();

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<string>('all');

  // Sort state
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Detail view state
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateWithRole | null>(null);
  const [candidateNotes, setCandidateNotes] = useState('');

  // Filter and sort candidates
  const filteredCandidates = useMemo(() => {
    let result = [...candidates];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.full_name.toLowerCase().includes(query) ||
          c.email?.toLowerCase().includes(query) ||
          c.job_role?.title.toLowerCase().includes(query)
      );
    }

    // Role filter
    if (roleFilter !== 'all') {
      result = result.filter((c) => c.job_role_id === roleFilter);
    }

    // Status filter
    if (statusFilter === 'shortlisted') {
      result = result.filter((c) => c.is_shortlisted);
    } else if (statusFilter === 'not_shortlisted') {
      result = result.filter((c) => !c.is_shortlisted);
    }

    // Score filter
    if (scoreFilter === 'high') {
      result = result.filter((c) => c.ats_score >= 70);
    } else if (scoreFilter === 'medium') {
      result = result.filter((c) => c.ats_score >= 50 && c.ats_score < 70);
    } else if (scoreFilter === 'low') {
      result = result.filter((c) => c.ats_score < 50);
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'full_name':
          comparison = a.full_name.localeCompare(b.full_name);
          break;
        case 'ats_score':
          comparison = a.ats_score - b.ats_score;
          break;
        case 'created_at':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [candidates, searchQuery, roleFilter, statusFilter, scoreFilter, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleViewCandidate = (candidate: CandidateWithRole) => {
    setSelectedCandidate(candidate);
    setCandidateNotes(candidate.notes || '');
  };

  const handleToggleShortlist = (candidate: CandidateWithRole) => {
    updateCandidate({
      id: candidate.id,
      updates: { is_shortlisted: !candidate.is_shortlisted },
    });
  };

  const handleSaveNotes = () => {
    if (selectedCandidate) {
      updateCandidate({
        id: selectedCandidate.id,
        updates: { notes: candidateNotes },
      });
      setSelectedCandidate(null);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    if (score >= 50) return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 text-muted-foreground" />;
    return sortOrder === 'asc' ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Candidates</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all evaluated candidates
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  {jobRoles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="shortlisted">Shortlisted</SelectItem>
                  <SelectItem value="not_shortlisted">Not Shortlisted</SelectItem>
                </SelectContent>
              </Select>

              <Select value={scoreFilter} onValueChange={setScoreFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by score" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Scores</SelectItem>
                  <SelectItem value="high">High (70%+)</SelectItem>
                  <SelectItem value="medium">Medium (50-69%)</SelectItem>
                  <SelectItem value="low">Low (&lt;50%)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {filteredCandidates.length} of {candidates.length} candidates
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Candidates table */}
        <Card>
          <CardContent className="p-0">
            {filteredCandidates.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead
                      className="cursor-pointer"
                      onClick={() => handleSort('full_name')}
                    >
                      <div className="flex items-center gap-2">
                        Name
                        <SortIcon field="full_name" />
                      </div>
                    </TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead
                      className="cursor-pointer"
                      onClick={() => handleSort('ats_score')}
                    >
                      <div className="flex items-center gap-2">
                        Score
                        <SortIcon field="ats_score" />
                      </div>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Skills Match</TableHead>
                    <TableHead
                      className="cursor-pointer"
                      onClick={() => handleSort('created_at')}
                    >
                      <div className="flex items-center gap-2">
                        Date
                        <SortIcon field="created_at" />
                      </div>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCandidates.map((candidate) => (
                    <TableRow key={candidate.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{candidate.full_name}</p>
                          {candidate.email && (
                            <p className="text-sm text-muted-foreground">{candidate.email}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {candidate.job_role?.title || 'Unknown'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn('font-mono', getScoreColor(candidate.ats_score))}>
                          {candidate.ats_score}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {candidate.is_shortlisted ? (
                          <Badge className="bg-green-600">Shortlisted</Badge>
                        ) : (
                          <Badge variant="secondary">Pending</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">
                          {candidate.matched_skills.length} / {candidate.matched_skills.length + candidate.missing_skills.length}
                        </p>
                      </TableCell>
                      <TableCell>
                        {format(new Date(candidate.created_at), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleViewCandidate(candidate)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleShortlist(candidate)}
                          >
                            {candidate.is_shortlisted ? (
                              <UserX className="h-4 w-4 text-red-600" />
                            ) : (
                              <UserCheck className="h-4 w-4 text-green-600" />
                            )}
                          </Button>
                          {canManageRoles && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteCandidate(candidate.id)}
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium">No candidates found</p>
                <p className="text-muted-foreground">
                  {candidates.length === 0
                    ? 'Upload resumes to start evaluating candidates'
                    : 'Try adjusting your search or filters'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Candidate detail dialog */}
      <Dialog open={!!selectedCandidate} onOpenChange={() => setSelectedCandidate(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{selectedCandidate?.full_name}</DialogTitle>
            <DialogDescription>
              {selectedCandidate?.job_role?.title} • Score: {selectedCandidate?.ats_score}%
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1">
            <div className="space-y-6 p-1">
              {/* Contact info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Email</Label>
                  <p className="font-medium">{selectedCandidate?.email || 'Not provided'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Phone</Label>
                  <p className="font-medium">{selectedCandidate?.phone || 'Not provided'}</p>
                </div>
              </div>

              {/* Skills breakdown */}
              <div className="space-y-4">
                <div>
                  <Label className="text-muted-foreground">
                    Matched Skills ({selectedCandidate?.matched_skills.length})
                  </Label>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedCandidate?.matched_skills.map((skill) => (
                      <Badge key={skill} className="bg-green-100 text-green-700">
                        {skill}
                      </Badge>
                    ))}
                    {selectedCandidate?.matched_skills.length === 0 && (
                      <p className="text-sm text-muted-foreground">No skills matched</p>
                    )}
                  </div>
                </div>

                <div>
                  <Label className="text-muted-foreground">
                    Missing Skills ({selectedCandidate?.missing_skills.length})
                  </Label>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedCandidate?.missing_skills.map((skill) => (
                      <Badge key={skill} variant="outline" className="text-red-600 border-red-200">
                        {skill}
                      </Badge>
                    ))}
                    {selectedCandidate?.missing_skills.length === 0 && (
                      <p className="text-sm text-muted-foreground">All skills matched!</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Resume preview */}
              <div>
                <Label className="text-muted-foreground">Resume Text</Label>
                <div className="mt-2 p-4 bg-muted rounded-lg max-h-48 overflow-y-auto">
                  <p className="text-sm whitespace-pre-wrap">
                    {selectedCandidate?.resume_text.slice(0, 1000)}
                    {(selectedCandidate?.resume_text.length || 0) > 1000 && '...'}
                  </p>
                </div>
              </div>

              {/* Notes */}
              <div>
                <Label htmlFor="notes">HR Notes</Label>
                <Textarea
                  id="notes"
                  value={candidateNotes}
                  onChange={(e) => setCandidateNotes(e.target.value)}
                  placeholder="Add notes about this candidate..."
                  className="mt-2"
                  rows={3}
                />
              </div>
            </div>
          </ScrollArea>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={() => setSelectedCandidate(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveNotes}>Save Notes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
