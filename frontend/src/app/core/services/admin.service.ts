import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AdminUserUpdateRequest, UserProfile } from '../../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:8080/admin';

  getOrganizerRequests(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.API_URL}/organizer-requests`);
  }

  approveOrganizerRequest(userId: number): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.API_URL}/organizer-requests/${userId}/approve`, {});
  }

  rejectOrganizerRequest(userId: number): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.API_URL}/organizer-requests/${userId}/reject`, {});
  }

  getAllUsers(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.API_URL}/users`);
  }

  updateUser(userId: number, payload: AdminUserUpdateRequest): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.API_URL}/users/${userId}`, payload);
  }
}
