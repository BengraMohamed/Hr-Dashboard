import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { DepartmentService } from '../services/department.service';
import { CompanyService } from '../services/company.service';
import { Department, DepartmentRequest } from '../models/department.model';
import { Company } from '../models/company.model';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { errorMessage, nz } from '../utils/helpers';

@Component({
  selector: 'app-departments',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './departments.component.html',
  styleUrl: './departments.component.css'
})
export class DepartmentsComponent {
  private api = inject(DepartmentService);
  private companyApi = inject(CompanyService);
  private fb = inject(FormBuilder);

  // ===== القائمة =====
  departments = signal<Department[]>([]);
  companies = signal<Company[]>([]);
  loading = signal(true);
  error = signal('');
  search = signal('');
  status = signal<'all' | 'active' | 'inactive'>('all');

  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.departments().filter(d => {
      const matchesText =
        d.name.toLowerCase().includes(text) ||
        d.code.toLowerCase().includes(text) ||
        this.companyName(d.companyId).toLowerCase().includes(text);
      const matchesStatus =
        this.status() === 'all' || (this.status() === 'active' ? d.active : !d.active);
      return matchesText && matchesStatus;
    });
  });

  total = computed(() => this.departments().length);
  activeCount = computed(() => this.departments().filter(d => d.active).length);
  inactiveCount = computed(() => this.total() - this.activeCount());

  // ===== النموذج =====
  showForm = signal(false);
  editingId = signal<number | null>(null);
  saving = signal(false);
  formError = signal('');

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    code: ['', Validators.required],
    description: [''],
    companyId: new FormControl<number | null>(null, Validators.required),
    active: [true]
  });

  // ===== الحذف =====
  toDelete = signal<Department | null>(null);
  deleting = signal(false);
  deleteError = signal('');

  // ===== الرسالة الصغيرة =====
  toast = signal<{ text: string; type: 'ok' | 'error' } | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.load();
    this.companyApi.getAll().subscribe({
      next: list => this.companies.set(list)
    });
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.api.getAll().subscribe({
      next: data => {
        this.departments.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load departments. Is the server running?');
        this.loading.set(false);
      }
    });
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  companyName(id: number): string {
    return this.companies().find(c => c.id === id)?.name ?? '#' + id;
  }

  // ----- إضافة -----
  openCreate() {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset();
    this.showForm.set(true);
  }

  // ----- تعديل -----
  openEdit(d: Department) {
    this.editingId.set(d.id);
    this.formError.set('');
    this.form.reset({
      name: d.name,
      code: d.code,
      description: d.description ?? '',
      companyId: d.companyId,
      active: d.active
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
    const body: DepartmentRequest = {
      name: v.name.trim(),
      code: v.code.trim(),
      description: nz(v.description),
      companyId: v.companyId as number,
      active: v.active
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
        this.showToast(id === null ? 'Department created' : 'Department updated');
        this.load();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      }
    });
  }

  // ----- حذف -----
  askDelete(d: Department) {
    this.deleteError.set('');
    this.toDelete.set(d);
  }

  cancelDelete() {
    this.toDelete.set(null);
  }

  confirmDelete() {
    const d = this.toDelete();
    if (!d) return;

    this.deleting.set(true);
    this.api.delete(d.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toDelete.set(null);
        this.showToast('Department deleted');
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