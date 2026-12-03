import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DepartmentService } from '../services/department.service';
import { EmployeeService } from '../services/employee.service';
import { CompanyService } from '../services/company.service';
import { JobPositionService } from '../services/job-position.service';
import { CandidateService } from '../services/candidate.service';
import { ApplicationService } from '../services/application.service';

@Component({
  selector: 'app-dashboard-home',
  imports: [RouterLink],
  templateUrl: './dashboard-home.component.html',
  styleUrl: './dashboard-home.component.css'
})
export class DashboardHomeComponent {
  private departmentApi = inject(DepartmentService);
  private employeeApi = inject(EmployeeService);
  private companyApi = inject(CompanyService);
  private jobApi = inject(JobPositionService);
  private candidateApi = inject(CandidateService);
  private applicationApi = inject(ApplicationService);

  departmentsCount = signal<number | null>(null);
  employeesCount = signal<number | null>(null);
  companiesCount = signal<number | null>(null);
  openPositionsCount = signal<number | null>(null);
  candidatesCount = signal<number | null>(null);
  activeApplicationsCount = signal<number | null>(null);
  error = signal('');

  constructor() {
    const fail = () => this.error.set('Could not reach the server.');

    this.departmentApi.getAll().subscribe({ next: l => this.departmentsCount.set(l.length), error: fail });
    this.employeeApi.getAll().subscribe({ next: l => this.employeesCount.set(l.length), error: fail });
    this.companyApi.getAll().subscribe({ next: l => this.companiesCount.set(l.length), error: fail });
    this.candidateApi.getAll().subscribe({ next: l => this.candidatesCount.set(l.length), error: fail });

    this.jobApi.getAll().subscribe({
      next: l => this.openPositionsCount.set(l.filter(p => p.status === 'OPEN').length),
      error: fail
    });

    // الطلبات الجارية = ليست توظيفًا ولا رفضًا ولا انسحابًا
    this.applicationApi.getAll().subscribe({
      next: l =>
        this.activeApplicationsCount.set(
          l.filter(a => !['HIRED', 'REJECTED', 'WITHDRAWN'].includes(a.status)).length
        ),
      error: fail
    });
  }
}