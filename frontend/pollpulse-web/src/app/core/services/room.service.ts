import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatRoom, CreateRoomRequest, RoomPublicView } from '../models/room.model';

@Injectable({ providedIn: 'root' })
export class RoomService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/rooms`;
  private publicBase = `${environment.apiBaseUrl}/api/public/rooms`;

  list(): Observable<ChatRoom[]> {
    return this.http.get<ChatRoom[]>(this.base);
  }

  get(id: number): Observable<ChatRoom> {
    return this.http.get<ChatRoom>(`${this.base}/${id}`);
  }

  create(req: CreateRoomRequest): Observable<ChatRoom> {
    return this.http.post<ChatRoom>(this.base, req);
  }

  close(id: number): Observable<ChatRoom> {
    return this.http.post<ChatRoom>(`${this.base}/${id}/close`, {});
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  /** Public participant view of a room. */
  getPublic(slug: string): Observable<RoomPublicView> {
    return this.http.get<RoomPublicView>(`${this.publicBase}/${slug}`);
  }
}
