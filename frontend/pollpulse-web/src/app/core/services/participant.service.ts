import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  QuestionResultsView,
  SurveyPublicView,
  VoteAck,
  VoteRequest,
} from '../models/participant.model';

/** Public, unauthenticated participant API. */
@Injectable({ providedIn: 'root' })
export class ParticipantService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/public/surveys`;

  getPublicView(slug: string): Observable<SurveyPublicView> {
    return this.http.get<SurveyPublicView>(`${this.base}/${slug}`);
  }

  vote(slug: string, questionId: number, req: VoteRequest): Observable<VoteAck> {
    return this.http.post<VoteAck>(`${this.base}/${slug}/questions/${questionId}/vote`, req);
  }

  getResults(slug: string, questionId: number): Observable<QuestionResultsView> {
    return this.http.get<QuestionResultsView>(`${this.base}/${slug}/questions/${questionId}/results`);
  }
}
