import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { ApplicationService } from '../services/application.service';
import { CandidateService } from '../services/candidate.service';
import { JobPositionService } from '../services/job-position.service';
import {
  APPLICATION_STATUSES,
  Application,
  ApplicationRequest,
  ApplicationStatus
} from '../models/application.model';
import { Candidate } from '../models/candidate.model';
import { JobPosition } from '../models/job-position.model';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { errorMessage, nz } from '../utils/helpers';

@Component({
  selector: 'app-applications',
  imports: [DatePipe, ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './applications.component.html',
  styleUrl: './applications.component.css'
})
export class ApplicationsComponent {
  private api = inject(ApplicationService);
  private candidateApi = inject(CandidateService);
  private jobApi = inject(JobPositionService);
  private fb = inject(FormBuilder);

  statuses = APPLICATION_STATUSES;
  ratings = [1, 2, 3, 4, 5];

  // ===== القائمة =====
  applications = signal<Application[]>([]);
  candidates = signal<Candidate[]>([]);
  positions = signal<JobPosition[]>([]);
  loading = signal(true);
  error = signal('');

  search = signal('');
  jobFilter = signal<'all' | number>('all');

  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.applications().filter(a => {
      const matchesText =
        !text ||
        a.candidateName.toLowerCase().includes(text) ||
        a.candidateEmail.toLowerCase().includes(text) ||
        a.jobTitle.toLowerCase().includes(text);
      const matchesJob = this.jobFilter() === 'all' || a.jobPositionId === this.jobFilter();
      return matchesText && matchesJob;
    });
  });

  // الأعمدة: كل مرحلة مع طلباتها
  columns = computed(() =>
    this.statuses.map(s => ({
      ...s,
      items: this.filtered().filter(a => a.status === s.value)
    }))
  );

  total = computed(() => this.filtered().length);
  activeCount = computed(
    () =>
      this.filtered().filter(a => !['HIRED', 'REJECTED', 'WITHDRAWN'].includes(a.status)).length
  );
  hiredCount = computed(() => this.filtered().filter(a => a.status === 'HIRED').length);
  rejectedCount = computed(() => this.filtered().filter(a => a.status === 'REJECTED').length);

  // عند الإضافة: المناصب المفتوحة فقط. عند التعديل: كل المناصب (والمنصب لا يتغير أصلًا)
  jobChoices = computed(() =>
    this.editingId() === null ? this.positions().filter(p => p.status === 'OPEN') : this.positions()
  );

  // ===== النموذج =====
  showForm = signal(false);
  editingId = signal<number | null>(null);
  saving = signal(false);
  formError = signal('');

  form = this.fb.nonNullable.group({
    candidateId: new FormControl<number | null>(null, Validators.required),
    jobPositionId: new FormControl<number | null>(null, Validators.required),
    status: ['APPLIED' as ApplicationStatus, Validators.required],
    appliedDate: ['', Validators.required],
    expectedSalary: new FormControl<number | null>(null, Validators.min(0)),
    interviewDate: [''],
    rating: new FormControl<number | null>(null),
    notes: ['']
  });

  // ===== الحذف =====
  toDelete = signal<Application | null>(null);
  deleting = signal(false);
  deleteError = signal('');

  // ===== الرسالة الصغيرة =====
  toast = signal<{ text: string; type: 'ok' | 'error' } | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.load();
    this.candidateApi.getAll().subscribe({ next: list => this.candidates.set(list) });
  }

  // نحمّل الطلبات والمناصب معًا، لأن المنصب قد يُغلق تلقائيًا بعد التوظيف
  load() {
    this.loading.set(true);
    this.error.set('');
    this.api.getAll().subscribe({
      next: data => {
        this.applications.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load applications. Is the server running?');
        this.loading.set(false);
      }
    });
    this.jobApi.getAll().subscribe({ next: list => this.positions.set(list) });
  }

  onSearch(event: Event) {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onJob(event: Event) {
    const v = (event.target as HTMLSelectElement).value;
    this.jobFilter.set(v === 'all' ? 'all' : Number(v));
  }

  stars(rating: number | null): string {
    if (!rating) return '';
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }

  money(n: number): string {
    return n.toLocaleString('en-US') + ' MAD';
  }

  // ----- نقل الطلب لمرحلة أخرى -----
  onMove(a: Application, event: Event) {
    const select = event.target as HTMLSelectElement;
    const status = select.value as ApplicationStatus;
    if (status === a.status) return;

    this.api.setStatus(a.id, status).subscribe({
      next: () => {
        this.showToast('Moved to ' + status.toLowerCase());
        this.load();
      },
      error: err => {
        select.value = a.status;   // نعيد القائمة للقيمة القديمة
        this.showToast(errorMessage(err), 'error');
      }
    });
  }

  // ----- إضافة -----
  openCreate() {
    this.editingId.set(null);
    this.formError.set('');
    this.form.controls.candidateId.enable();
    this.form.controls.jobPositionId.enable();
    this.form.reset({
      status: 'APPLIED',
      appliedDate: new Date().toLocaleDateString('en-CA')   // تاريخ اليوم
    });
    this.showForm.set(true);
  }

  // ----- تعديل (المرشح والمنصب لا يتغيران) -----
  openEdit(a: Application) {
    this.editingId.set(a.id);
    this.formError.set('');
    this.form.controls.candidateId.disable();
    this.form.controls.jobPositionId.disable();
    this.form.reset({
      candidateId: a.candidateId,
      jobPositionId: a.jobPositionId,
      status: a.status,
      appliedDate: a.appliedDate,
      expectedSalary: a.expectedSalary,
      interviewDate: a.interviewDate ?? '',
      rating: a.rating,
      notes: a.notes ?? ''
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

    const v = this.form.getRawValue();   // يشمل الحقول المعطّلة
    const body: ApplicationRequest = {
      candidateId: v.candidateId as number,
      jobPositionId: v.jobPositionId as number,
      status: v.status,
      appliedDate: v.appliedDate,
      expectedSalary: v.expectedSalary,
      interviewDate: nz(v.interviewDate),
      rating: v.rating,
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
        this.showToast(id === null ? 'Application created' : 'Application updated');
        this.load();
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(errorMessage(err));
      }
    });
  }

  // ----- حذف -----
  askDelete(a: Application) {
    this.deleteError.set('');
    this.toDelete.set(a);
  }

  cancelDelete() {
    this.toDelete.set(null);
  }

  confirmDelete() {
    const a = this.toDelete();
    if (!a) return;

    this.deleting.set(true);
    this.api.delete(a.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toDelete.set(null);
        this.showToast('Application deleted');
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
    this.toastTimer = setTimeout(() => this.toast.set(null), 3500);
  }
}