export const APPLICATION_STATUSES = [
  { value: 'APPLIED', label: 'Applied', icon: '📥' },
  { value: 'SCREENING', label: 'Screening', icon: '🔍' },
  { value: 'INTERVIEW', label: 'Interview', icon: '🎤' },
  { value: 'OFFER', label: 'Offer', icon: '📝' },
  { value: 'HIRED', label: 'Hired', icon: '✅' },
  { value: 'REJECTED', label: 'Rejected', icon: '❌' },
  { value: 'WITHDRAWN', label: 'Withdrawn', icon: '↩️' }
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]['value'];

export interface Application {
  id: number;
  candidateId: number;
  jobPositionId: number;
  status: ApplicationStatus;
  appliedDate: string;
  expectedSalary: number | null;
  interviewDate: string | null;
  rating: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  departmentName: string;
  companyName: string;
}

export interface ApplicationRequest {
  candidateId: number;
  jobPositionId: number;
  status: ApplicationStatus;
  appliedDate: string;
  expectedSalary: number | null;
  interviewDate: string | null;
  rating: number | null;
  notes: string | null;
}