/**
 * Resume Upload Page
 * 
 * Allows users to upload multiple resumes for a selected job role.
 * Processes resumes and calculates ATS scores automatically.
 */

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useJobRoles } from '@/hooks/useJobRoles';
import { useCandidates } from '@/hooks/useCandidates';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { parseResume, isValidResumeFile, formatFileSize } from '@/lib/resume-parser';
import { calculateATSScore } from '@/lib/ats-scoring';
import { JobRole, ResumeParseResult } from '@/types/ats';
import {
  Upload,
  FileText,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface UploadedFile {
  file: File;
  id: string;
  status: 'pending' | 'processing' | 'success' | 'error';
  parseResult?: ResumeParseResult;
  score?: number;
  error?: string;
}

export default function UploadResumes() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { jobRoles, isLoading: rolesLoading } = useJobRoles();
  const { addCandidate } = useCandidates();
  const { toast } = useToast();

  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);

  const selectedRole = jobRoles.find((r) => r.id === selectedRoleId);

  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files) return;

    const newFiles: UploadedFile[] = [];

    Array.from(files).forEach((file) => {
      if (isValidResumeFile(file)) {
        newFiles.push({
          file,
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          status: 'pending',
        });
      } else {
        toast({
          title: 'Invalid file format',
          description: `${file.name} is not a supported format. Please upload PDF, DOCX, or TXT files.`,
          variant: 'destructive',
        });
      }
    });

    setUploadedFiles((prev) => [...prev, ...newFiles]);
  }, [toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const removeFile = useCallback((id: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const processResumes = async () => {
    if (!selectedRole || uploadedFiles.length === 0) {
      toast({
        title: 'Missing information',
        description: 'Please select a job role and upload at least one resume.',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);
    setProcessedCount(0);

    const threshold = selectedRole.min_score_threshold;
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < uploadedFiles.length; i++) {
      const uploadedFile = uploadedFiles[i];

      if (uploadedFile.status === 'success') {
        setProcessedCount((prev) => prev + 1);
        continue;
      }

      // Update status to processing
      setUploadedFiles((prev) =>
        prev.map((f) =>
          f.id === uploadedFile.id ? { ...f, status: 'processing' as const } : f
        )
      );

      try {
        // Parse the resume
        const parseResult = await parseResume(uploadedFile.file);

        // Calculate ATS score
        const scoreResult = calculateATSScore(
          parseResult.text,
          selectedRole.required_skills,
          threshold
        );

        // Determine candidate name
        const candidateName = parseResult.extractedName || 
          uploadedFile.file.name.replace(/\.(pdf|docx|txt)$/i, '');

        // Save to database
        await addCandidate({
          full_name: candidateName,
          email: parseResult.extractedEmail || null,
          phone: parseResult.extractedPhone || null,
          job_role_id: selectedRole.id,
          resume_text: parseResult.text,
          resume_file_name: uploadedFile.file.name,
          matched_skills: scoreResult.matchedSkills,
          missing_skills: scoreResult.missingSkills,
          ats_score: scoreResult.score,
          is_shortlisted: scoreResult.isShortlisted,
          notes: null,
          uploaded_by: user?.id || null,
          evaluated_at: new Date().toISOString(),
        });

        // Update file status
        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.id === uploadedFile.id
              ? {
                  ...f,
                  status: 'success' as const,
                  parseResult,
                  score: scoreResult.score,
                }
              : f
          )
        );

        successCount++;
      } catch (error) {
        console.error('Error processing resume:', error);

        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.id === uploadedFile.id
              ? {
                  ...f,
                  status: 'error' as const,
                  error: error instanceof Error ? error.message : 'Failed to process resume',
                }
              : f
          )
        );

        errorCount++;
      }

      setProcessedCount((prev) => prev + 1);
    }

    setIsProcessing(false);

    toast({
      title: 'Processing complete',
      description: `${successCount} resume(s) processed successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}.`,
      variant: successCount > 0 ? 'default' : 'destructive',
    });
  };

  const getStatusIcon = (status: UploadedFile['status']) => {
    switch (status) {
      case 'processing':
        return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'bg-green-100 text-green-700';
    if (score >= 50) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  const successfulUploads = uploadedFiles.filter((f) => f.status === 'success').length;

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Upload Resumes</h1>
          <p className="text-muted-foreground mt-1">
            Upload candidate resumes to evaluate them against job requirements.
          </p>
        </div>

        {/* Step 1: Select Job Role */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Badge variant="outline">Step 1</Badge>
              Select Job Role
            </CardTitle>
            <CardDescription>
              Choose the position candidates are applying for
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="job-role">Job Role</Label>
                <Select
                  value={selectedRoleId}
                  onValueChange={setSelectedRoleId}
                  disabled={rolesLoading || isProcessing}
                >
                  <SelectTrigger id="job-role">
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

              {selectedRole && (
                <div className="p-4 bg-muted rounded-lg space-y-3">
                  <div>
                    <p className="text-sm font-medium">Required Skills ({selectedRole.required_skills.length})</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {selectedRole.required_skills.map((skill) => (
                        <Badge key={skill} variant="secondary" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Shortlist threshold: <span className="font-medium">{selectedRole.min_score_threshold}%</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Upload Files */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Badge variant="outline">Step 2</Badge>
              Upload Resume Files
            </CardTitle>
            <CardDescription>
              Drag and drop or click to upload PDF, DOCX, or TXT files
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={cn(
                'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
                isDragOver
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-muted-foreground/50',
                isProcessing && 'pointer-events-none opacity-50'
              )}
            >
              <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg font-medium">Drop files here or click to upload</p>
              <p className="text-sm text-muted-foreground mt-1">
                Supports PDF, DOCX, and TXT files
              </p>
              <Input
                type="file"
                accept=".pdf,.docx,.txt"
                multiple
                onChange={(e) => handleFileSelect(e.target.files)}
                className="hidden"
                id="file-upload"
                disabled={isProcessing}
              />
              <Button variant="outline" className="mt-4" asChild>
                <label htmlFor="file-upload" className="cursor-pointer">
                  Browse Files
                </label>
              </Button>
            </div>

            {/* File list */}
            {uploadedFiles.length > 0 && (
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">
                    Uploaded Files ({uploadedFiles.length})
                  </p>
                  {!isProcessing && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setUploadedFiles([])}
                    >
                      Clear all
                    </Button>
                  )}
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {uploadedFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center gap-3 p-3 rounded-lg border bg-card"
                    >
                      {getStatusIcon(file.status)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{file.file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(file.file.size)}
                          {file.error && (
                            <span className="text-red-600 ml-2">{file.error}</span>
                          )}
                        </p>
                      </div>
                      {file.score !== undefined && (
                        <Badge className={getScoreColor(file.score)}>
                          {file.score}%
                        </Badge>
                      )}
                      {file.status !== 'processing' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => removeFile(file.id)}
                          disabled={isProcessing}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Process button and progress */}
        <Card>
          <CardContent className="pt-6">
            {isProcessing && (
              <div className="mb-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Processing resumes...</span>
                  <span>
                    {processedCount} / {uploadedFiles.length}
                  </span>
                </div>
                <Progress
                  value={(processedCount / uploadedFiles.length) * 100}
                />
              </div>
            )}

            <div className="flex gap-4">
              <Button
                onClick={processResumes}
                disabled={!selectedRoleId || uploadedFiles.length === 0 || isProcessing}
                className="flex-1"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Process {uploadedFiles.length} Resume{uploadedFiles.length !== 1 ? 's' : ''}
                  </>
                )}
              </Button>

              {successfulUploads > 0 && (
                <Button variant="outline" onClick={() => navigate('/candidates')}>
                  View Candidates
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Algorithm explanation for academic purposes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">How the ATS Scoring Works</CardTitle>
            <CardDescription>
              Transparent algorithm for academic evaluation
            </CardDescription>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <p className="text-muted-foreground">
              The ATS score is calculated using a straightforward keyword-matching algorithm:
            </p>
            <div className="bg-muted p-4 rounded-lg font-mono text-sm mt-3">
              ATS Score = (Matched Skills ÷ Total Required Skills) × 100%
            </div>
            <ul className="text-sm text-muted-foreground mt-4 space-y-2">
              <li>• Each skill from the job requirements is checked against the resume text</li>
              <li>• Case-insensitive matching with support for common abbreviations</li>
              <li>• Candidates scoring {selectedRole?.min_score_threshold || 70}% or above are automatically shortlisted</li>
              <li>• All matched and missing skills are recorded for detailed analysis</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
