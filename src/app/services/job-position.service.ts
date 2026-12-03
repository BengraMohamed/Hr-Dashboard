import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { JobPosition, JobPositionRequest, JobStatus } from '../models/job-position.model';

@Injectable({ providedIn: 'root' })
export class JobPositionService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8080/api/job-positions';

  getAll(): Observable<JobPosition[]> {
    return this.http.get<JobPosition[]>(this.url);
  }

  create(body: JobPositionRequest): Observable<JobPosition> {
    return this.http.post<JobPosition>(this.url, body);
  }

  update(id: number, body: JobPositionRequest): Observable<JobPosition> {
    return this.http.put<JobPosition>(`${this.url}/${id}`, body);
  }

  // إغلاق أو إعادة فتح
  setStatus(id: number, status: JobStatus): Observable<JobPosition> {
    return this.http.put<JobPosition>(`${this.url}/${id}/status`, { status });
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.url}/${id}`, { responseType: 'text' });
  }
}