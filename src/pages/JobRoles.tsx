/**
 * Job Roles Page
 * 
 * Displays predefined job roles with their skill requirements.
 * HR Managers and Admins can edit skill requirements.
 */

import { useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { useJobRoles } from '@/hooks/useJobRoles';
import { useCandidates } from '@/hooks/useCandidates';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { JobRole } from '@/types/ats';
import {
  Briefcase,
  Edit,
  Users,
  Target,
  Plus,
  X,
  Check,
} from 'lucide-react';

export default function JobRoles() {
  const { canManageJobRoles } = useAuth();
  const { jobRoles, updateJobRole, isUpdating } = useJobRoles();
  const { candidates } = useCandidates();
  const { toast } = useToast();

  const [editingRole, setEditingRole] = useState<JobRole | null>(null);
  const [editedSkills, setEditedSkills] = useState<string[]>([]);
  const [editedOptionalSkills, setEditedOptionalSkills] = useState<string[]>([]);
  const [editedThreshold, setEditedThreshold] = useState(70);
  const [newSkill, setNewSkill] = useState('');
  const [newOptionalSkill, setNewOptionalSkill] = useState('');

  const getCandidateCountForRole = (roleId: string) => {
    return candidates.filter((c) => c.job_role_id === roleId).length;
  };

  const getShortlistedCountForRole = (roleId: string) => {
    return candidates.filter((c) => c.job_role_id === roleId && c.is_shortlisted).length;
  };

  const handleEditRole = (role: JobRole) => {
    setEditingRole(role);
    setEditedSkills([...role.required_skills]);
    setEditedOptionalSkills([...role.optional_skills]);
    setEditedThreshold(role.min_score_threshold);
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !editedSkills.includes(newSkill.trim())) {
      setEditedSkills([...editedSkills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setEditedSkills(editedSkills.filter((s) => s !== skill));
  };

  const handleAddOptionalSkill = () => {
    if (newOptionalSkill.trim() && !editedOptionalSkills.includes(newOptionalSkill.trim())) {
      setEditedOptionalSkills([...editedOptionalSkills, newOptionalSkill.trim()]);
      setNewOptionalSkill('');
    }
  };

  const handleRemoveOptionalSkill = (skill: string) => {
    setEditedOptionalSkills(editedOptionalSkills.filter((s) => s !== skill));
  };

  const handleSaveChanges = () => {
    if (!editingRole) return;

    if (editedSkills.length === 0) {
      toast({
        title: 'Required skills needed',
        description: 'Please add at least one required skill.',
        variant: 'destructive',
      });
      return;
    }

    updateJobRole({
      id: editingRole.id,
      updates: {
        required_skills: editedSkills,
        optional_skills: editedOptionalSkills,
        min_score_threshold: editedThreshold,
      },
    });

    setEditingRole(null);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Job Roles</h1>
          <p className="text-muted-foreground mt-1">
            View and manage job roles with their skill requirements
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobRoles.map((role) => {
            const candidateCount = getCandidateCountForRole(role.id);
            const shortlistedCount = getShortlistedCountForRole(role.id);

            return (
              <Card key={role.id} className="relative">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Briefcase className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{role.title}</CardTitle>
                        <CardDescription className="text-xs">
                          {role.required_skills.length} required skills
                        </CardDescription>
                      </div>
                    </div>
                    {canManageJobRoles && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEditRole(role)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Stats */}
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{candidateCount} candidates</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <span>{shortlistedCount} shortlisted</span>
                    </div>
                  </div>

                  {/* Skills preview */}
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      Required Skills
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {role.required_skills.slice(0, 5).map((skill) => (
                        <Badge key={skill} variant="secondary" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                      {role.required_skills.length > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{role.required_skills.length - 5} more
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Threshold */}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Shortlist threshold</span>
                    <Badge variant="outline">{role.min_score_threshold}%</Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Detailed view with accordion */}
        <Card>
          <CardHeader>
            <CardTitle>Skill Requirements by Role</CardTitle>
            <CardDescription>
              Detailed breakdown of required and optional skills for each position
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {jobRoles.map((role) => (
                <AccordionItem key={role.id} value={role.id}>
                  <AccordionTrigger className="text-left">
                    <div className="flex items-center gap-3">
                      <Briefcase className="h-4 w-4" />
                      <span>{role.title}</span>
                      <Badge variant="secondary" className="ml-2">
                        {role.required_skills.length} skills
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      {role.description && (
                        <p className="text-sm text-muted-foreground">{role.description}</p>
                      )}

                      <div>
                        <p className="text-sm font-medium mb-2">Required Skills</p>
                        <div className="flex flex-wrap gap-1.5">
                          {role.required_skills.map((skill) => (
                            <Badge key={skill} variant="secondary">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {role.optional_skills.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-2">Optional Skills (Nice to Have)</p>
                          <div className="flex flex-wrap gap-1.5">
                            {role.optional_skills.map((skill) => (
                              <Badge key={skill} variant="outline">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="pt-2 border-t">
                        <p className="text-sm">
                          <span className="text-muted-foreground">Shortlist threshold: </span>
                          <span className="font-medium">{role.min_score_threshold}%</span>
                        </p>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>

      {/* Edit dialog */}
      <Dialog open={!!editingRole} onOpenChange={() => setEditingRole(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit {editingRole?.title}</DialogTitle>
            <DialogDescription>
              Modify the skill requirements and shortlist threshold
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Required skills */}
            <div className="space-y-3">
              <Label>Required Skills</Label>
              <div className="flex flex-wrap gap-1.5">
                {editedSkills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="gap-1">
                    {skill}
                    <button
                      onClick={() => handleRemoveSkill(skill)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add a skill..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddSkill()}
                />
                <Button type="button" size="icon" onClick={handleAddSkill}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Optional skills */}
            <div className="space-y-3">
              <Label>Optional Skills (Nice to Have)</Label>
              <div className="flex flex-wrap gap-1.5">
                {editedOptionalSkills.map((skill) => (
                  <Badge key={skill} variant="outline" className="gap-1">
                    {skill}
                    <button
                      onClick={() => handleRemoveOptionalSkill(skill)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add an optional skill..."
                  value={newOptionalSkill}
                  onChange={(e) => setNewOptionalSkill(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddOptionalSkill()}
                />
                <Button type="button" size="icon" variant="outline" onClick={handleAddOptionalSkill}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Threshold */}
            <div className="space-y-2">
              <Label htmlFor="threshold">Shortlist Threshold (%)</Label>
              <Input
                id="threshold"
                type="number"
                min={0}
                max={100}
                value={editedThreshold}
                onChange={(e) => setEditedThreshold(Number(e.target.value))}
              />
              <p className="text-xs text-muted-foreground">
                Candidates scoring above this percentage will be automatically shortlisted
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingRole(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveChanges} disabled={isUpdating}>
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
