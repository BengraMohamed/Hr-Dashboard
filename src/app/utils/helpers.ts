import { HttpErrorResponse } from '@angular/common/http';

// نص فارغ ← null (حتى لا نخزّن "" في قاعدة البيانات)
export function nz(value: string | null | undefined): string | null {
    const t = (value ?? '').trim();
    return t === '' ? null : t;
}

// يستخرج رسالة الخطأ التي كتبناها في Spring Boot
export function errorMessage(err: unknown): string {
    if (!(err instanceof HttpErrorResponse)) return 'Something went wrong.';
    if (err.status === 0) return 'Cannot reach the server. Is Spring Boot running?';

    let body: unknown = err.error;

    // عند استعمال responseType: 'text' يصل الخطأ كنص
    if (typeof body === 'string') {
        const raw: string = body;          // نسخة نصية صريحة النوع
        try {
            body = JSON.parse(raw);
        } catch {
            return raw.trim() || 'Request failed.';
        }
    }

    // رسائلنا شكلها {"error": "..."} بدون حقل status
    if (body && typeof body === 'object') {
        const b = body as { error?: string; status?: number };
        if (b.error && b.status === undefined) return b.error;
    }

    if (err.status === 400) return 'Invalid data. Please check the form.';
    if (err.status === 404) return 'Item not found. It may have been deleted.';
    return 'Server error (' + err.status + ').';
}