import { EmploymentType, SalaryStatus } from './employee-options';

export interface Employee {
  id: number;
  name: string;
  address: string;
  phoneNumber: string;
  matricule: string;
  hireDate: string;
  jobTitle: string;
  employmentType: EmploymentType;
  salaryStatus: SalaryStatus;
  terminationDate: string | null;
  departmentId: number | null;
  managerId: number | null;
  departmentName: string | null;
  managerName: string | null;
  active: boolean;
}


export interface EmployeeRequest {
  name: string;
  address: string;
  phoneNumber: string;
  matricule: string;
  hireDate: string;
  jobTitle: string;
  employmentType: EmploymentType;
  salaryStatus: SalaryStatus;
  terminationDate: string | null;
  departmentId: number | null;
  managerId: number | null;
}