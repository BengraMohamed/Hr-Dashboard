import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Application, ApplicationRequest, ApplicationStatus } from '../models/application.model';

@Injectable({ providedIn: 'root' })
export class ApplicationService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8080/api/applications';

  getAll(): Observable<Application[]> {
    return this.http.get<Application[]>(this.url);
  }

  create(body: ApplicationRequest): Observable<Application> {
    return this.http.post<Application>(this.url, body);
  }

  update(id: number, body: ApplicationRequest): Observable<Application> {
    return this.http.put<Application>(`${this.url}/${id}`, body);
  }

  // نقل الطلب لمرحلة أخرى
  setStatus(id: number, status: ApplicationStatus): Observable<Application> {
    return this.http.put<Application>(`${this.url}/${id}/status`, { status });
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.url}/${id}`, { responseType: 'text' });
  }
}