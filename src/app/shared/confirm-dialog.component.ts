import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="modal-backdrop" (click)="cancelled.emit()">
      <div class="modal modal-sm" (click)="$event.stopPropagation()">
        <h2>{{ title() }}</h2>
        <p class="modal-text">{{ message() }}</p>

        @if (error()) {
          <p class="form-error">{{ error() }}</p>
        }

        <div class="modal-actions">
          <button class="btn-light" (click)="cancelled.emit()" [disabled]="busy()">Cancel</button>
          <button class="btn-danger" (click)="confirmed.emit()" [disabled]="busy()">
            {{ busy() ? 'Deleting...' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class ConfirmDialogComponent {
  title = input('Delete');
  message = input('');
  busy = input(false);
  error = input('');

  confirmed = output<void>();
  cancelled = output<void>();
}