export interface Department {
  id: number;
  name: string;
  code: string;
  description: string | null;
  companyId: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}


export interface DepartmentRequest {
  name: string;
  code: string;
  description: string | null;
  companyId: number;
  active: boolean;
}