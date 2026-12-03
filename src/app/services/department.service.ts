import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Department, DepartmentRequest } from '../models/department.model';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8080/api/departments';

  getAll(): Observable<Department[]> {
    return this.http.get<Department[]>(this.url);
  }

  create(body: DepartmentRequest): Observable<Department> {
    return this.http.post<Department>(this.url, body);
  }

  update(id: number, body: DepartmentRequest): Observable<string> {
    return this.http.put(`${this.url}/${id}`, body, { responseType: 'text' });
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.url}/${id}`, { responseType: 'text' });
  }
}