export const CANDIDATE_SOURCES = [
  { value: 'LINKEDIN', label: 'LinkedIn' },
  { value: 'REKRUTE', label: 'Rekrute' },
  { value: 'EMPLOI_MA', label: 'Emploi.ma' },
  { value: 'ANAPEC', label: 'ANAPEC' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'WEBSITE', label: 'Company website' },
  { value: 'JOB_FAIR', label: 'Job fair' },
  { value: 'OTHER', label: 'Other' }
] as const;

export type CandidateSource = (typeof CANDIDATE_SOURCES)[number]['value'];

export interface Candidate {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  city: string | null;
  currentJobTitle: string | null;
  yearsExperience: number | null;
  source: CandidateSource;
  resumeUrl: string | null;
  linkedinUrl: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  applicationsCount: number;
}

export interface CandidateRequest {
  fullName: string;
  email: string;
  phone: string | null;
  city: string | null;
  currentJobTitle: string | null;
  yearsExperience: number | null;
  source: CandidateSource;
  resumeUrl: string | null;
  linkedinUrl: string | null;
  notes: string | null;
}