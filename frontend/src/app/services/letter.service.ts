import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { Letter, LetterStats, LetterType, ProgramDuration } from '../models/certificate.model';

@Injectable({
  providedIn: 'root'
})
export class LetterService {
  private get apiUrl(): string {
    const host = typeof window !== 'undefined' && window.location ? window.location.hostname : 'localhost';
    return `http://${host}:5000/api/letters`;
  }

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getDurations(): Observable<{ durations: ProgramDuration[] }> {
    return this.http.get<{ durations: ProgramDuration[] }>(`${this.apiUrl}/durations`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  addDuration(label: string): Observable<{ message: string; duration: ProgramDuration }> {
    return this.http.post<{ message: string; duration: ProgramDuration }>(
      `${this.apiUrl}/durations`,
      { label },
      { headers: this.authService.getAuthHeaders() }
    );
  }

  deleteDuration(id: string | number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/durations/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  getStats(): Observable<LetterStats> {
    return this.http.get<LetterStats>(`${this.apiUrl}/stats`, {
      headers: this.authService.getAuthHeaders()
    });
  }

  getLetters(filters: {
    letter_type?: LetterType | '';
    search?: string;
    duration?: string;
    instructor?: string;
    status?: string;
  } = {}): Observable<{ letters: Letter[]; total: number }> {
    let params = new HttpParams();
    if (filters.letter_type) params = params.set('letter_type', filters.letter_type);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.duration) params = params.set('duration', filters.duration);
    if (filters.instructor) params = params.set('instructor', filters.instructor);
    if (filters.status) params = params.set('status', filters.status);

    return this.http.get<{ letters: Letter[]; total: number }>(this.apiUrl, {
      headers: this.authService.getAuthHeaders(),
      params
    });
  }

  generateLetter(data: {
    letter_type: LetterType;
    student_name: string;
    student_email?: string;
    college_name?: string;
    program_name: string;
    duration_label: string;
    start_date: string;
    end_date?: string;
    issue_date: string;
    stipend_amount?: string;
    stipend_cycle?: string;
    instructor_name?: string;
    performance_summary?: string;
  }): Observable<{ message: string; letter: Letter }> {
    return this.http.post<{ message: string; letter: Letter }>(this.apiUrl, data, {
      headers: this.authService.getAuthHeaders()
    });
  }

  updateLetter(id: string | number, data: Partial<Letter>): Observable<{ message: string; letter: Letter }> {
    return this.http.put<{ message: string; letter: Letter }>(`${this.apiUrl}/${id}`, data, {
      headers: this.authService.getAuthHeaders()
    });
  }

  downloadLetterPdf(id: string | number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, {
      headers: this.authService.getAuthHeaders(),
      responseType: 'blob'
    });
  }

  deleteLetter(id: string | number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`, {
      headers: this.authService.getAuthHeaders()
    });
  }
}
