/**
 * ATS Scoring Algorithm
 * 
 * This module implements a transparent keyword-matching algorithm for calculating
 * ATS (Applicant Tracking System) scores. The algorithm is designed to be:
 * 1. Easy to understand for academic evaluation
 * 2. Transparent in its scoring methodology
 * 3. Based on real-world corporate hiring practices
 * 
 * ALGORITHM EXPLANATION:
 * -----------------------
 * The ATS score is calculated using the formula:
 * 
 *   ATS Score = (Number of Matched Skills / Total Required Skills) × 100%
 * 
 * A candidate is considered "shortlisted" if their score >= threshold (default 70%)
 */

import { ATSScoreResult } from '@/types/ats';

/**
 * Normalizes a skill string for comparison
 * - Converts to lowercase
 * - Removes extra whitespace
 * - Handles common abbreviations
 */
function normalizeSkill(skill: string): string {
  return skill.toLowerCase().trim();
}

/**
 * Creates skill variations for flexible matching
 * Example: "JavaScript" -> ["javascript", "js", "java script"]
 */
function getSkillVariations(skill: string): string[] {
  const normalized = normalizeSkill(skill);
  const variations = [normalized];
  
  // Common abbreviations and variations
  const abbreviations: Record<string, string[]> = {
    'javascript': ['js', 'java script', 'ecmascript'],
    'typescript': ['ts', 'type script'],
    'python': ['py'],
    'react': ['reactjs', 'react.js', 'react js'],
    'node.js': ['nodejs', 'node'],
    'rest api': ['restful', 'rest apis', 'restful api', 'api'],
    'sql': ['mysql', 'postgresql', 'postgres', 'sqlite', 'database'],
    'machine learning': ['ml', 'deep learning', 'artificial intelligence', 'ai'],
    'user research': ['ux research', 'user testing'],
    'figma': ['figma design'],
    'adobe xd': ['xd'],
    'power bi': ['powerbi', 'power-bi'],
    'google analytics': ['ga', 'analytics'],
    'social media marketing': ['social media', 'smm'],
    'search engine optimization': ['seo'],
    'pay per click': ['ppc'],
    'human resources': ['hr'],
    'project management': ['pm', 'project manager'],
    'agile': ['agile methodology', 'agile development'],
    'scrum': ['scrum master', 'scrum methodology'],
    'continuous integration': ['ci/cd', 'ci', 'cd', 'devops'],
    'tensorflow': ['tf'],
    'natural language processing': ['nlp'],
    'data visualization': ['data viz', 'visualization'],
    'statistical analysis': ['statistics', 'statistical'],
    'requirements gathering': ['requirements analysis', 'business requirements'],
    'stakeholder management': ['stakeholder communication'],
  };
  
  // Add abbreviations if they exist
  if (abbreviations[normalized]) {
    variations.push(...abbreviations[normalized]);
  }
  
  // Also check if the normalized skill matches any abbreviation
  Object.entries(abbreviations).forEach(([fullForm, abbrevs]) => {
    if (abbrevs.includes(normalized)) {
      variations.push(fullForm);
    }
  });
  
  return variations;
}

/**
 * Checks if a skill is present in the resume text
 * Uses flexible matching with skill variations
 */
function isSkillInResume(skill: string, resumeText: string): boolean {
  const normalizedResume = resumeText.toLowerCase();
  const variations = getSkillVariations(skill);
  
  return variations.some(variation => {
    // Use word boundary matching to avoid partial matches
    // For example, "R" should not match "React"
    const regex = new RegExp(`\\b${variation.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    return regex.test(normalizedResume);
  });
}

/**
 * Calculates the ATS score for a candidate
 * 
 * @param resumeText - The extracted text content from the candidate's resume
 * @param requiredSkills - Array of required skills for the job role
 * @param threshold - Minimum score percentage for shortlisting (default: 70)
 * @returns ATSScoreResult with score, matched/missing skills, and shortlist status
 * 
 * EXAMPLE:
 * If a job requires 10 skills and a candidate has 7 of them:
 * Score = (7 / 10) × 100 = 70%
 * Since 70% >= 70% threshold, candidate is shortlisted
 */
export function calculateATSScore(
  resumeText: string,
  requiredSkills: string[],
  threshold: number = 70
): ATSScoreResult {
  // Edge case: no required skills
  if (requiredSkills.length === 0) {
    return {
      score: 100,
      matchedSkills: [],
      missingSkills: [],
      isShortlisted: true,
    };
  }
  
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  
  // Check each required skill against the resume
  requiredSkills.forEach(skill => {
    if (isSkillInResume(skill, resumeText)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  });
  
  // Calculate percentage score
  const score = Math.round((matchedSkills.length / requiredSkills.length) * 100);
  
  // Determine shortlist status based on threshold
  const isShortlisted = score >= threshold;
  
  return {
    score,
    matchedSkills,
    missingSkills,
    isShortlisted,
  };
}

/**
 * Extracts potential contact information from resume text
 * Used for auto-populating candidate details
 */
export function extractContactInfo(resumeText: string): {
  name?: string;
  email?: string;
  phone?: string;
} {
  const result: { name?: string; email?: string; phone?: string } = {};
  
  // Extract email using regex
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const emailMatch = resumeText.match(emailRegex);
  if (emailMatch) {
    result.email = emailMatch[0];
  }
  
  // Extract phone number (various formats)
  const phoneRegex = /(?:\+?1[-.\s]?)?(?:\(?[0-9]{3}\)?[-.\s]?)?[0-9]{3}[-.\s]?[0-9]{4}/;
  const phoneMatch = resumeText.match(phoneRegex);
  if (phoneMatch) {
    result.phone = phoneMatch[0];
  }
  
  // Try to extract name (usually at the beginning, often in larger font/caps)
  // This is a simplified approach - look for the first line that looks like a name
  const lines = resumeText.split('\n').filter(line => line.trim());
  if (lines.length > 0) {
    const firstLine = lines[0].trim();
    // Check if it looks like a name (2-4 words, no special characters)
    const nameRegex = /^[A-Za-z]+(?:\s+[A-Za-z]+){0,3}$/;
    if (nameRegex.test(firstLine) && firstLine.length < 50) {
      result.name = firstLine;
    }
  }
  
  return result;
}

/**
 * Counts experience-related keywords in resume
 * Useful for comparing candidates beyond just skill matching
 */
export function countExperienceKeywords(resumeText: string): number {
  const experienceKeywords = [
    'years of experience',
    'years experience',
    'worked on',
    'managed',
    'led',
    'developed',
    'implemented',
    'designed',
    'created',
    'built',
    'delivered',
    'achieved',
    'increased',
    'improved',
    'reduced',
    'team',
    'project',
    'client',
    'stakeholder',
  ];
  
  const normalizedText = resumeText.toLowerCase();
  let count = 0;
  
  experienceKeywords.forEach(keyword => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    const matches = normalizedText.match(regex);
    if (matches) {
      count += matches.length;
    }
  });
  
  return count;
}
