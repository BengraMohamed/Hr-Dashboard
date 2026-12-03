import { Routes } from '@angular/router';
import { DashboardHomeComponent } from './dashboard-home/dashboard-home.component';
import { CompaniesComponent } from './companies/companies.component';
import { DepartmentsComponent } from './departments/departments.component';
import { EmployeesComponent } from './employees/employees.component';
import { JobPositionsComponent } from './job-positions/job-positions.component';
import { CandidatesComponent } from './candidates/candidates.component';
import { ApplicationsComponent } from './applications/applications.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

  { path: 'dashboard', component: DashboardHomeComponent },
  { path: 'companies', component: CompaniesComponent },
  { path: 'departments', component: DepartmentsComponent },
  { path: 'employees', component: EmployeesComponent },
  { path: 'job-positions', component: JobPositionsComponent },
  { path: 'candidates', component: CandidatesComponent },
  { path: 'applications', component: ApplicationsComponent },

  { path: '**', redirectTo: 'dashboard' }
];