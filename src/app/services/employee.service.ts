import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Employee, EmployeeRequest } from '../models/employee.model';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8080/api/employees';

  getAll(): Observable<Employee[]> {
    return this.http.get<Employee[]>(this.url);
  }

  create(body: EmployeeRequest): Observable<Employee> {
    return this.http.post<Employee>(this.url, body);
  }

  update(id: number, body: EmployeeRequest): Observable<Employee> {
    return this.http.put<Employee>(`${this.url}/${id}`, body);
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.url}/${id}`, { responseType: 'text' });
  }
}