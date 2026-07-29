import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatMessage, SendChatRequest } from '../models/chat.model';

/** Public live-chat API for a standalone chat room. */
@Injectable({ providedIn: 'root' })
export class ChatService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/public/rooms`;

  history(slug: string): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.base}/${slug}/chat`);
  }

  send(slug: string, req: SendChatRequest): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(`${this.base}/${slug}/chat`, req);
  }
}
