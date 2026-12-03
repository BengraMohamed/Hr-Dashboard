export interface Company {
  id: number;
  name: string;
  code: string;
  taxId: string | null;
  country: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  foundedDate: string | null;
  active: boolean;
}



export interface CompanyRequest {
  name: string;
  code: string;
  taxId: string | null;
  country: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  foundedDate: string | null;
  active: boolean;
}