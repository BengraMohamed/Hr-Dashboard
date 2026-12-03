import { EmploymentType } from './employee-options';

export const JOB_STATUSES = [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'OPEN', label: 'Open' },
    { value: 'ON_HOLD', label: 'On hold' },
    { value: 'CLOSED', label: 'Closed' }
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number]['value'];

export interface JobPosition {
    id: number;
    title: string;
    departmentId: number;
    location: string;
    employmentType: EmploymentType;
    headcount: number;
    status: JobStatus;
    hiringManagerId: number | null;
    salaryMin: number | null;
    salaryMax: number | null;
    openDate: string;
    closeDate: string | null;
    createdAt: string;
    updatedAt: string;
    departmentName: string;
    companyName: string;
    hiringManagerName: string | null;
    
    hiredCount: number;
    applicationsCount: number;
}

export interface JobPositionRequest {
    title: string;
    departmentId: number;
    location: string;
    employmentType: EmploymentType;
    headcount: number;
    status: JobStatus;
    hiringManagerId: number | null;
    salaryMin: number | null;
    salaryMax: number | null;
    openDate: string;
    closeDate: string | null;

}