import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { EmployeeService } from '../services/employee.service';
import { DepartmentService } from '../services/department.service';
import { CompanyService } from '../services/company.service';
import { Employee, EmployeeRequest } from '../models/employee.model';
import { Department } from '../models/department.model';
import { Company } from '../models/company.model';
import {
  EMPLOYMENT_TYPES,
  SALARY_STATUSES,
  EmploymentType,
  SalaryStatus,
  labelOf
} from '../models/employee-options';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { errorMessage, nz } from '../utils/helpers';

@Component({
  selector: 'app-employees',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './employees.component.html',
  styleUrl: './employees.component.css'
})
export class EmployeesComponent {
  private api = inject(EmployeeService);
  private departmentApi = inject(DepartmentService);
  private companyApi = inject(CompanyService);
  private fb = inject(FormBuilder);

  employmentTypes = EMPLOYMENT_TYPES;
  salaryStatuses = SALARY_STATUSES;

  // ===== القائمة =====
  employees = signal<Employee[]>([]);
  departments = signal<Department[]>([]);
  companies = signal<Company[]>([]);
  loading = signal(true);
  error = signal('');

  search = signal('');
  typeFilter = signal('all');
  statusFilter = signal<'all' | 'active' | 'left'>('all');

  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.employees().filter(e => {
      const matchesText =
        !text ||
        e.name.toLowerCase().includes(text) ||
        e.matricule.toLowerCase().includes(text) ||
        e.jobTitle.toLowerCase().includes(text) ||
        (e.departmentName ?? '').toLowerCase().includes(text);
      const matchesType = this.typeFilter() === 'all' || e.employmentType === this.typeFilter();
      const matchesStatus =
        this.statusFilter() === 'all' ||
        (this.statusFilter() === 'active' ? e.active : !e.active);
      return matchesText && matchesType && matchesStatus;
    });
  });

  total = computed(() => this.employees().length);
  activeCount = computed(() => this.employees().filter(e => e.active).length);
  leftCount = computed(() => this.total() - this.activeCount());

  // ===== النموذج =====
  showForm = signal(false);
  editingId = signal<number | null>(null);
  saving = signal(false);
  formError = signal('');

  // قائمة المديرين: كل الموظفين ما عدا الموظف الذي نعدّله (لا يكون مدير نفسه)
  managerOptions = computed(() =>
    this.employees().filter(e => e.id !== this.editingId())
  );

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    address: ['', Validators.required],
    phoneNumber: ['', [Validators.required, Validators.pattern(/^[+0-9 ]{6,20}$/)]],
    matricule: ['', Validators.required],
    jobTitle: ['', Validators.required],
    hireDate: ['', Validators.required],
    terminationDate: [''],
    employmentType: ['CDI' as EmploymentType, Validators.required],
    salaryStatus: ['SALAIRE_MENSUEL' as SalaryStatus, Validators.required],
    departmentId: new FormControl<number | null>(null),
    managerId: new FormControl<number | null>(null)
  });

  // ===== الحذف =====
  toDelete = signal<Employee | null>(null);
  deleting = signal(false);
  deleteError = signal('');

  // ===== الرسالة الصغيرة =====
  toast = signal<{ text: string; type: 'ok' | 'error' } | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.load();
    this.departmentApi.getAll().subscribe({ next: list => this.departments.set(list) });
    this.companyApi.getAll().subscribe({ next: list => this.companies.set(list) });
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.api.getAll().subscribe({
      next: data => {
        this.employees.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load employees. Is the server running?');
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

  salaryLabel(value: string) {
    return labelOf(SALARY_STATUSES, value);
  }

  initial(name: string): string {
    return name ? name.trim().charAt(0).toUpperCase() : '?';
  }

  // نص القسم في القائمة: "HR (Tech Corp)"
  departmentLabel(d: Department): string {
    const company = this.companies().find(c => c.id === d.companyId)?.name;
    return company ? `${d.name} (${company})` : d.name;
  }

  // ----- إضافة -----
  openCreate() {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({ hireDate: new Date().toLocaleDateString('en-CA') });  // تاريخ اليوم
    this.showForm.set(true);
  }

  // ----- تعديل -----
  openEdit(e: Employee) {
    this.editingId.set(e.id);
    this.formError.set('');
    this.form.reset({
      name: e.name,
      address: e.address,
      phoneNumber: e.phoneNumber,
      matricule: e.matricule,
      jobTitle: e.jobTitle,
      hireDate: e.hireDate,
      terminationDate: e.terminationDate ?? '',
      employmentType: e.employmentType,
      salaryStatus: e.salaryStatus,
      departmentId: e.departmentId,
      managerId: e.managerId
    });
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please fill the required fields correctly (phone: 6-20 digits).');
      return;
    }

    const v = this.form.getRawValue();
    const body: EmployeeRequest = {
      name: v.name.trim(),
      address: v.address.trim(),
      phoneNumber: v.phoneNumber.trim(),
      matricule: v.matricule.trim(),
      jobTitle: v.jobTitle.trim(),
      hireDate: v.hireDate,
      terminationDate: nz(v.terminationDate),
      employmentType: v.employmentType,
      salaryStatus: v.salaryStatus,
      departmentId: v.departmentId,
      managerId: v.managerId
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
        this.showToast(id === null ? 'Employee created' : 'Employee updated');
        this.load();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      }
    });
  }

  // ----- حذف -----
  askDelete(e: Employee) {
    this.deleteError.set('');
    this.toDelete.set(e);
  }

  cancelDelete() {
    this.toDelete.set(null);
  }

  confirmDelete() {
    const e = this.toDelete();
    if (!e) return;

    this.deleting.set(true);
    this.api.delete(e.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toDelete.set(null);
        this.showToast('Employee deleted');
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
}