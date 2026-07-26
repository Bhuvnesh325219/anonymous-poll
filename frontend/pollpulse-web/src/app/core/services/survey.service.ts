import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateQuestionRequest,
  CreateSurveyRequest,
  QuestionDto,
  Survey,
  SurveySummary,
  UpdateQuestionRequest,
  UpdateSurveyRequest,
} from '../models/survey.model';
import { QuestionResultsView } from '../models/participant.model';

/** Owner-facing survey + question API (all endpoints require a JWT). */
@Injectable({ providedIn: 'root' })
export class SurveyService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/surveys`;

  list(): Observable<SurveySummary[]> {
    return this.http.get<SurveySummary[]>(this.base);
  }

  get(id: number): Observable<Survey> {
    return this.http.get<Survey>(`${this.base}/${id}`);
  }

  /** Owner view of a question's results (durable, ignores the show-results flag). */
  getQuestionResults(id: number, questionId: number): Observable<QuestionResultsView> {
    return this.http.get<QuestionResultsView>(`${this.base}/${id}/questions/${questionId}/results`);
  }

  create(req: CreateSurveyRequest): Observable<Survey> {
    return this.http.post<Survey>(this.base, req);
  }

  update(id: number, req: UpdateSurveyRequest): Observable<Survey> {
    return this.http.put<Survey>(`${this.base}/${id}`, req);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  publish(id: number): Observable<Survey> {
    return this.http.post<Survey>(`${this.base}/${id}/publish`, {});
  }

  close(id: number): Observable<Survey> {
    return this.http.post<Survey>(`${this.base}/${id}/close`, {});
  }

  setActiveQuestion(id: number, questionId: number | null): Observable<Survey> {
    return this.http.put<Survey>(`${this.base}/${id}/active-question`, { questionId });
  }

  addQuestion(id: number, req: CreateQuestionRequest): Observable<QuestionDto> {
    return this.http.post<QuestionDto>(`${this.base}/${id}/questions`, req);
  }

  updateQuestion(id: number, questionId: number, req: UpdateQuestionRequest): Observable<QuestionDto> {
    return this.http.put<QuestionDto>(`${this.base}/${id}/questions/${questionId}`, req);
  }

  deleteQuestion(id: number, questionId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/questions/${questionId}`);
  }

  setShowResults(id: number, questionId: number, showResults: boolean): Observable<QuestionDto> {
    return this.http.patch<QuestionDto>(
      `${this.base}/${id}/questions/${questionId}/show-results`,
      { showResults },
    );
  }
}
