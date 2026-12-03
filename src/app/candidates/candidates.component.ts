import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { CandidateService } from '../services/candidate.service';
import {
  CANDIDATE_SOURCES,
  Candidate,
  CandidateRequest,
  CandidateSource
} from '../models/candidate.model';
import { labelOf } from '../models/employee-options';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { errorMessage, nz } from '../utils/helpers';

@Component({
  selector: 'app-candidates',
  imports: [ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './candidates.component.html',
  styleUrl: './candidates.component.css'
})
export class CandidatesComponent {
  private api = inject(CandidateService);
  private fb = inject(FormBuilder);

  sources = CANDIDATE_SOURCES;

  // ===== القائمة =====
  candidates = signal<Candidate[]>([]);
  loading = signal(true);
  error = signal('');

  search = signal('');
  sourceFilter = signal('all');

  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.candidates().filter(c => {
      const matchesText =
        !text ||
        c.fullName.toLowerCase().includes(text) ||
        c.email.toLowerCase().includes(text) ||
        (c.city ?? '').toLowerCase().includes(text) ||
        (c.currentJobTitle ?? '').toLowerCase().includes(text);
      const matchesSource = this.sourceFilter() === 'all' || c.source === this.sourceFilter();
      return matchesText && matchesSource;
    });
  });

  total = computed(() => this.candidates().length);
  inProcess = computed(() => this.candidates().filter(c => c.applicationsCount > 0).length);
  notApplied = computed(() => this.total() - this.inProcess());

  // ===== النموذج =====
  showForm = signal(false);
  editingId = signal<number | null>(null);
  saving = signal(false);
  formError = signal('');

  form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.pattern(/^$|^[+0-9 ]{6,20}$/)],
    city: [''],
    currentJobTitle: [''],
    yearsExperience: new FormControl<number | null>(null, [Validators.min(0), Validators.max(60)]),
    source: ['LINKEDIN' as CandidateSource, Validators.required],
    resumeUrl: ['', Validators.pattern(/^$|^https?:\/\/\S+$/i)],
    linkedinUrl: ['', Validators.pattern(/^$|^https?:\/\/\S+$/i)],
    notes: ['']
  });

  // ===== الحذف =====
  toDelete = signal<Candidate | null>(null);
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
        this.candidates.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load candidates. Is the server running?');
        this.loading.set(false);
      }
    });
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onSource(event: Event) {
    this.sourceFilter.set((event.target as HTMLSelectElement).value);
  }

  sourceLabel(value: string) {
    return labelOf(CANDIDATE_SOURCES, value);
  }

  initial(name: string): string {
    return name ? name.trim().charAt(0).toUpperCase() : '?';
  }

  // ----- إضافة -----
  openCreate() {
    this.editingId.set(null);
    this.formError.set('');
    this.form.reset({ source: 'LINKEDIN' });
    this.showForm.set(true);
  }

  // ----- تعديل -----
  openEdit(c: Candidate) {
    this.editingId.set(c.id);
    this.formError.set('');
    this.form.reset({
      fullName: c.fullName,
      email: c.email,
      phone: c.phone ?? '',
      city: c.city ?? '',
      currentJobTitle: c.currentJobTitle ?? '',
      yearsExperience: c.yearsExperience,
      source: c.source,
      resumeUrl: c.resumeUrl ?? '',
      linkedinUrl: c.linkedinUrl ?? '',
      notes: c.notes ?? ''
    });
    this.showForm.set(true);
  }

  closeForm() {
    this.showForm.set(false);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please check the form: name and a valid email are required.');
      return;
    }

    const v = this.form.getRawValue();
    const body: CandidateRequest = {
      fullName: v.fullName.trim(),
      email: v.email.trim(),
      phone: nz(v.phone),
      city: nz(v.city),
      currentJobTitle: nz(v.currentJobTitle),
      yearsExperience: v.yearsExperience,
      source: v.source,
      resumeUrl: nz(v.resumeUrl),
      linkedinUrl: nz(v.linkedinUrl),
      notes: nz(v.notes)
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
        this.showToast(id === null ? 'Candidate created' : 'Candidate updated');
        this.load();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      }
    });
  }

  // ----- حذف -----
  askDelete(c: Candidate) {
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
        this.showToast('Candidate deleted');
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