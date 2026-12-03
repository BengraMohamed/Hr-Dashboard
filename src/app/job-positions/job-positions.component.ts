import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { JobPositionService } from '../services/job-position.service';
import { DepartmentService } from '../services/department.service';
import { CompanyService } from '../services/company.service';
import { EmployeeService } from '../services/employee.service';
import {
  JOB_STATUSES,
  JobPosition,
  JobPositionRequest,
  JobStatus
} from '../models/job-position.model';
import { Department } from '../models/department.model';
import { Company } from '../models/company.model';
import { Employee } from '../models/employee.model';
import { EMPLOYMENT_TYPES, EmploymentType, labelOf } from '../models/employee-options';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { errorMessage, nz } from '../utils/helpers';

@Component({
  selector: 'app-job-positions',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './job-positions.component.html',
  styleUrl: './job-positions.component.css'
})
export class JobPositionsComponent {
  private api = inject(JobPositionService);
  private departmentApi = inject(DepartmentService);
  private companyApi = inject(CompanyService);
  private employeeApi = inject(EmployeeService);
  private fb = inject(FormBuilder);

  statuses = JOB_STATUSES;
  employmentTypes = EMPLOYMENT_TYPES;

  // ===== القائمة =====
  positions = signal<JobPosition[]>([]);
  departments = signal<Department[]>([]);
  companies = signal<Company[]>([]);
  employees = signal<Employee[]>([]);
  loading = signal(true);
  error = signal('');

  search = signal('');
  statusFilter = signal<'all' | JobStatus>('all');
  typeFilter = signal('all');

  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.positions().filter(p => {
      const matchesText =
        !text ||
        p.title.toLowerCase().includes(text) ||
        p.departmentName.toLowerCase().includes(text) ||
        p.companyName.toLowerCase().includes(text) ||
        p.location.toLowerCase().includes(text);
      const matchesStatus = this.statusFilter() === 'all' || p.status === this.statusFilter();
      const matchesType = this.typeFilter() === 'all' || p.employmentType === this.typeFilter();
      return matchesText && matchesStatus && matchesType;
    });
  });

  total = computed(() => this.positions().length);
  openCount = computed(() => this.positions().filter(p => p.status === 'OPEN').length);
  closedCount = computed(() => this.positions().filter(p => p.status === 'CLOSED').length);
  // مجموع الأشخاص المطلوبين في المناصب المفتوحة
  seatsOpen = computed(() =>
    this.positions()
      .filter(p => p.status === 'OPEN')
      .reduce((sum, p) => sum + p.headcount, 0)
  );

  // ===== النموذج =====
  showForm = signal(false);
  editingId = signal<number | null>(null);
  saving = signal(false);
  formError = signal('');

  form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    departmentId: new FormControl<number | null>(null, Validators.required),
    location: ['', Validators.required],
    employmentType: ['CDI' as EmploymentType, Validators.required],
    headcount: new FormControl<number | null>(1, [Validators.required, Validators.min(1)]),
    status: ['OPEN' as JobStatus, Validators.required],
    hiringManagerId: new FormControl<number | null>(null),
    salaryMin: new FormControl<number | null>(null, Validators.min(0)),
    salaryMax: new FormControl<number | null>(null, Validators.min(0)),
    openDate: ['', Validators.required],
    closeDate: ['']
  });

  // ===== الحذف =====
  toDelete = signal<JobPosition | null>(null);
  deleting = signal(false);
  deleteError = signal('');

  // ===== الرسالة الصغيرة =====
  toast = signal<{ text: string; type: 'ok' | 'error' } | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.load();
    this.departmentApi.getAll().subscribe({ next: list => this.departments.set(list) });
    this.companyApi.getAll().subscribe({ next: list => this.companies.set(list) });
    this.employeeApi.getAll().subscribe({ next: list => this.employees.set(list) });
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.api.getAll().subscribe({
      next: data => {
        this.positions.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load job positions. Is the server running?');
        this.loading.set(false);
      }
    });
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onType(event: Event) {
    this.typeFilter.set((event.target as HTMLSelectElement).value);
  }

  typeLabel(value: string) {
    return labelOf(EMPLOYMENT_TYPES, value);
  }

  statusLabel(value: string) {
    return labelOf(JOB_STATUSES, value);
  }

  // نص القسم في القائمة: "IT (Tech Corp)"
  departmentLabel(d: Department): string {
    const company = this.companies().find(c => c.id === d.companyId)?.name;
    return company ? `${d.name} (${company})` : d.name;
  }

  // "8,000 – 12,000 MAD"
  salaryText(p: JobPosition): string {
    const f = (n: number) => n.toLocaleString('en-US');
    if (p.salaryMin !== null && p.salaryMax !== null) {
      return `${f(p.salaryMin)} – ${f(p.salaryMax)} MAD`;
    }
    if (p.salaryMin !== null) return `From ${f(p.salaryMin)} MAD`;
    if (p.salaryMax !== null) return `Up to ${f(p.salaryMax)} MAD`;
    return 'Not specified';
  }

  // ----- إضافة -----
  openCreate() {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({
      employmentType: 'CDI',
      headcount: 1,
      status: 'OPEN',
      openDate: new Date().toLocaleDateString('en-CA')   // تاريخ اليوم
    });
    this.showForm.set(true);
  }

  // ----- تعديل -----
  openEdit(p: JobPosition) {
    this.editingId.set(p.id);
    this.formError.set('');
    this.form.reset({
      title: p.title,
      departmentId: p.departmentId,
      location: p.location,
      employmentType: p.employmentType,
      headcount: p.headcount,
      status: p.status,
      hiringManagerId: p.hiringManagerId,
      salaryMin: p.salaryMin,
      salaryMax: p.salaryMax,
      openDate: p.openDate,
      closeDate: p.closeDate ?? ''
    });
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please fill the required fields correctly.');
      return;
    }

    const v = this.form.getRawValue();

    if (v.salaryMin !== null && v.salaryMax !== null && v.salaryMin > v.salaryMax) {
      this.formError.set('Minimum salary cannot be greater than maximum salary.');
      return;
    }
    if (v.closeDate && v.closeDate < v.openDate) {
      this.formError.set('Close date cannot be before open date.');
      return;
    }

    const body: JobPositionRequest = {
      title: v.title.trim(),
      departmentId: v.departmentId as number,
      location: v.location.trim(),
      employmentType: v.employmentType,
      headcount: v.headcount as number,
      status: v.status,
      hiringManagerId: v.hiringManagerId,
      salaryMin: v.salaryMin,
      salaryMax: v.salaryMax,
      openDate: v.openDate,
      closeDate: nz(v.closeDate)
    };

    const id = this.editingId();
    const request$: Observable<unknown> =
      id === null ? this.api.create(body) : this.api.update(id, body);

    this.saving.set(true);
    this.formError.set('');

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.showToast(id === null ? 'Job position created' : 'Job position updated');
        this.load();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      }
    });
  }

  // ----- إغلاق / إعادة فتح بضغطة زر -----
  toggleStatus(p: JobPosition) {
    const next: JobStatus = p.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
    this.api.setStatus(p.id, next).subscribe({
      next: () => {
        this.showToast(next === 'CLOSED' ? 'Position closed' : 'Position reopened');
        this.load();
      },
      error: err => this.showToast(errorMessage(err), 'error')
    });
  }

  // ----- حذف -----
  askDelete(p: JobPosition) {
    this.deleteError.set('');
    this.toDelete.set(p);
  }

  cancelDelete() {
    this.toDelete.set(null);
  }

  confirmDelete() {
    const p = this.toDelete();
    if (!p) return;

    this.deleting.set(true);
    this.api.delete(p.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toDelete.set(null);
        this.showToast('Job position deleted');
        this.load();
      },
      error: err => {
        this.deleting.set(false);
        this.deleteError.set(errorMessage(err));
      }
    });
  }

  showToast(text: string, type: 'ok' | 'error' = 'ok') {
    this.toast.set({ text, type });
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 3000);
  }



  // نسبة اكتمال التوظيف
  progress(p: JobPosition): number {
    return Math.min(100, Math.round((p.hiredCount / p.headcount) * 100));
  }
}