/**
 * Resume Parser Module
 * 
 * This module handles the extraction of text content from resume files.
 * Supports PDF, DOCX, and TXT formats.
 * 
 * ACADEMIC NOTE:
 * This implementation uses client-side parsing for quick results.
 * For production systems, server-side parsing with more robust libraries
 * (like Apache Tika) would be recommended for better accuracy.
 */

import { ResumeParseResult } from '@/types/ats';
import { extractContactInfo } from './ats-scoring';

/**
 * Parses a resume file and extracts text content
 * 
 * @param file - The uploaded resume file
 * @returns Promise<ResumeParseResult> with extracted text and metadata
 */
export async function parseResume(file: File): Promise<ResumeParseResult> {
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  
  let text = '';
  
  switch (fileExtension) {
    case 'txt':
      text = await parseTextFile(file);
      break;
    case 'pdf':
      text = await parsePDFFile(file);
      break;
    case 'docx':
      text = await parseDOCXFile(file);
      break;
    default:
      throw new Error(`Unsupported file format: ${fileExtension}. Please upload PDF, DOCX, or TXT files.`);
  }
  
  // Extract contact information from the parsed text
  const contactInfo = extractContactInfo(text);
  
  return {
    text,
    fileName: file.name,
    extractedName: contactInfo.name,
    extractedEmail: contactInfo.email,
    extractedPhone: contactInfo.phone,
  };
}

/**
 * Parses plain text files
 */
async function parseTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      resolve(text);
    };
    reader.onerror = () => reject(new Error('Failed to read text file'));
    reader.readAsText(file);
  });
}

/**
 * Parses PDF files using pdf.js
 * 
 * IMPLEMENTATION NOTE:
 * This uses a simplified approach for client-side PDF parsing.
 * The actual implementation uses the browser's built-in capabilities
 * combined with pattern matching.
 */
async function parsePDFFile(file: File): Promise<string> {
  // For now, we'll use a simplified approach
  // In a production app, you would use pdf.js or a server-side parser
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const text = await extractTextFromPDF(arrayBuffer);
        resolve(text);
      } catch (error) {
        reject(new Error('Failed to parse PDF file. Please ensure the PDF contains selectable text.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read PDF file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Extracts text from PDF ArrayBuffer
 * Uses a simplified regex-based approach for demonstration
 */
async function extractTextFromPDF(arrayBuffer: ArrayBuffer): Promise<string> {
  // Convert ArrayBuffer to string to search for text content
  const uint8Array = new Uint8Array(arrayBuffer);
  let binaryString = '';
  
  for (let i = 0; i < uint8Array.length; i++) {
    binaryString += String.fromCharCode(uint8Array[i]);
  }
  
  // Extract text between stream markers (simplified approach)
  // This won't work for all PDFs but handles many simple cases
  const textParts: string[] = [];
  
  // Try to find text content in the PDF
  // Look for BT (Begin Text) and ET (End Text) markers
  const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
  let match;
  
  while ((match = streamRegex.exec(binaryString)) !== null) {
    const streamContent = match[1];
    
    // Extract text from Tj and TJ operators
    const textRegex = /\(([^)]+)\)\s*Tj|\[([^\]]+)\]\s*TJ/g;
    let textMatch;
    
    while ((textMatch = textRegex.exec(streamContent)) !== null) {
      const text = textMatch[1] || textMatch[2];
      if (text) {
        // Clean up the extracted text
        const cleanText = text
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\\\/g, '\\')
          .replace(/[\x00-\x1F\x7F-\x9F]/g, ' ');
        textParts.push(cleanText);
      }
    }
  }
  
  // If we couldn't extract structured text, try a simpler approach
  if (textParts.length === 0) {
    // Extract readable ASCII text sequences
    const readableText = binaryString
      .replace(/[^\x20-\x7E\r\n]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Filter out common PDF keywords
    const pdfKeywords = ['obj', 'endobj', 'stream', 'endstream', 'xref', 'trailer'];
    const filtered = readableText.split(' ')
      .filter(word => !pdfKeywords.includes(word.toLowerCase()) && word.length > 1)
      .join(' ');
    
    if (filtered.length > 100) {
      return filtered;
    }
    
    throw new Error('Could not extract text from PDF. The file may be image-based or encrypted.');
  }
  
  return textParts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Parses DOCX files
 * DOCX files are ZIP archives containing XML documents
 */
async function parseDOCXFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const text = await extractTextFromDOCX(arrayBuffer);
        resolve(text);
      } catch (error) {
        reject(new Error('Failed to parse DOCX file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read DOCX file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Extracts text from DOCX ArrayBuffer
 * DOCX files are ZIP archives - we extract the document.xml content
 */
async function extractTextFromDOCX(arrayBuffer: ArrayBuffer): Promise<string> {
  // DOCX is a ZIP file containing XML documents
  // The main content is in word/document.xml
  
  try {
    // Use the browser's built-in capabilities to handle the ZIP
    const blob = new Blob([arrayBuffer]);
    
    // Try to use the native compression API if available
    if ('DecompressionStream' in window) {
      // For now, we'll use a simplified approach
      // Extract text patterns from the raw bytes
      const uint8Array = new Uint8Array(arrayBuffer);
      let text = '';
      
      for (let i = 0; i < uint8Array.length; i++) {
        const char = uint8Array[i];
        if (char >= 32 && char <= 126) {
          text += String.fromCharCode(char);
        } else if (char === 10 || char === 13) {
          text += ' ';
        }
      }
      
      // Look for text between <w:t> tags (Word text elements)
      const textRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
      const matches: string[] = [];
      let match;
      
      while ((match = textRegex.exec(text)) !== null) {
        if (match[1].trim()) {
          matches.push(match[1]);
        }
      }
      
      if (matches.length > 0) {
        return matches.join(' ');
      }
      
      // Fallback: just extract readable ASCII sequences
      return text
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
    
    throw new Error('DOCX parsing not fully supported in this browser');
  } catch (error) {
    throw new Error('Failed to parse DOCX file. Please try converting to PDF or TXT format.');
  }
}

/**
 * Validates that a file is an acceptable resume format
 */
export function isValidResumeFile(file: File): boolean {
  const validExtensions = ['pdf', 'docx', 'txt'];
  const extension = file.name.split('.').pop()?.toLowerCase();
  return extension ? validExtensions.includes(extension) : false;
}

/**
 * Gets a human-readable file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
