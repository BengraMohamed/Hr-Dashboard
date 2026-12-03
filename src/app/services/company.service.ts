import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Company, CompanyRequest } from '../models/company.model';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8080/api/companies';

  getAll(): Observable<Company[]> {
    return this.http.get<Company[]>(this.url);
  }

  create(body: CompanyRequest): Observable<Company> {
    return this.http.post<Company>(this.url, body);
  }

  // الخادم يرجع نصًا ("Updated.") وليس JSON
  update(id: number, body: CompanyRequest): Observable<string> {
    return this.http.put(`${this.url}/${id}`, body, { responseType: 'text' });
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.url}/${id}`, { responseType: 'text' });
  }
}