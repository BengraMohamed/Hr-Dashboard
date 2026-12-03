import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { CompanyService } from '../services/company.service';
import { Company, CompanyRequest } from '../models/company.model';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { errorMessage, nz } from '../utils/helpers';

@Component({
  selector: 'app-companies',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './companies.component.html',
  styleUrl: './companies.component.css'
})
export class CompaniesComponent {
  private api = inject(CompanyService);
  private fb = inject(FormBuilder);

  // ===== MENU =====
  companies = signal<Company[]>([]);
  loading = signal(true);
  error = signal('');

  search = signal('');
  country = signal('all');
  status = signal<'all' | 'active' | 'inactive'>('all');

  countries = computed(() => {
    const set = new Set<string>();
    this.companies().forEach(c => {
      if (c.country) set.add(c.country);
    });
    return [...set].sort();
  });

  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.companies().filter(c => {
      const matchesText =
        !text ||
        c.name.toLowerCase().includes(text) ||
        c.code.toLowerCase().includes(text) ||
        (c.email ?? '').toLowerCase().includes(text) ||
        (c.taxId ?? '').toLowerCase().includes(text);
      const matchesCountry = this.country() === 'all' || c.country === this.country();
      const matchesStatus =
        this.status() === 'all' || (this.status() === 'active' ? c.active : !c.active);
      return matchesText && matchesCountry && matchesStatus;
    });
  });

  total = computed(() => this.companies().length);
  activeCount = computed(() => this.companies().filter(c => c.active).length);
  inactiveCount = computed(() => this.total() - this.activeCount());

  // ===== النموذج (إضافة / تعديل) =====
  showForm = signal(false);
  editingId = signal<number | null>(null);   // null = إضافة، رقم = تعديل
  saving = signal(false);
  formError = signal('');

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    code: ['', Validators.required],
    taxId: [''],
    country: [''],
    address: [''],
    phone: [''],
    email: ['', Validators.email],
    website: [''],
    foundedDate: [''],
    active: [true]
  });

  // ===== الحذف =====
  toDelete = signal<Company | null>(null);
  deleting = signal(false);
  deleteError = signal('');

  // ===== الرسالة الصغيرة =====
  toast = signal<{ text: string; type: 'ok' | 'error' } | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.api.getAll().subscribe({
      next: data => {
        this.companies.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load companies. Is the server running?');
        this.loading.set(false);
      }
    });
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onCountry(event: Event) {
    this.country.set((event.target as HTMLSelectElement).value);
  }

  initials(name: string): string {
    return name ? name.trim().slice(0, 2).toUpperCase() : '?';
  }

  fullUrl(url: string): string {
    return /^https?:\/\//i.test(url) ? url : 'https://' + url;
  }

  // ----- إضافة -----
  openCreate() {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset();
    this.showForm.set(true);
  }

  // ----- تعديل -----
  openEdit(c: Company) {
    this.editingId.set(c.id);
    this.formError.set('');
    this.form.reset({
      name: c.name,
      code: c.code,
      taxId: c.taxId ?? '',
      country: c.country ?? '',
      address: c.address ?? '',
      phone: c.phone ?? '',
      email: c.email ?? '',
      website: c.website ?? '',
      foundedDate: c.foundedDate ?? '',
      active: c.active
    });
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
  }

  // ----- حفظ (إضافة أو تعديل حسب editingId) -----
  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please fill the required fields correctly.');
      return;
    }

    const v = this.form.getRawValue();
    const body: CompanyRequest = {
      name: v.name.trim(),
      code: v.code.trim(),
      taxId: nz(v.taxId),
      country: nz(v.country),
      address: nz(v.address),
      phone: nz(v.phone),
      email: nz(v.email),
      website: nz(v.website),
      foundedDate: nz(v.foundedDate),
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
        this.showToast(id === null ? 'Company created' : 'Company updated');
        this.load();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      }
    });
  }

  // ----- حذف -----
  askDelete(c: Company) {
    this.deleteError.set('');
    this.toDelete.set(c);
  }

  cancelDelete() {
    this.toDelete.set(null);
  }

  confirmDelete() {
    const c = this.toDelete();
    if (!c) return;

    this.deleting.set(true);
    this.api.delete(c.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toDelete.set(null);
        this.showToast('Company deleted');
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