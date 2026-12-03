import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Candidate, CandidateRequest } from '../models/candidate.model';

@Injectable({ providedIn: 'root' })
export class CandidateService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8080/api/candidates';

  getAll(): Observable<Candidate[]> {
    return this.http.get<Candidate[]>(this.url);
  }

  create(body: CandidateRequest): Observable<Candidate> {
    return this.http.post<Candidate>(this.url, body);
  }

  update(id: number, body: CandidateRequest): Observable<Candidate> {
    return this.http.put<Candidate>(`${this.url}/${id}`, body);
  }

  delete(id: number): Observable<string> {
    return this.http.delete(`${this.url}/${id}`, { responseType: 'text' });
  }
}