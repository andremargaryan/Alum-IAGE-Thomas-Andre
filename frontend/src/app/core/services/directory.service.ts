import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  DirectoryMember,
  DirectorySuggestions,
  ParcoursUpdateRequest
} from '../../models/directory.model';

@Injectable({
  providedIn: 'root'
})
export class DirectoryService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:8080/api';

  getDirectory(): Observable<DirectoryMember[]> {
    return this.http.get<DirectoryMember[]>(`${this.API_URL}/directory`);
  }

  getSuggestions(): Observable<DirectorySuggestions> {
    return this.http.get<DirectorySuggestions>(`${this.API_URL}/directory/suggestions`);
  }

  getUserProfile(userId: number): Observable<DirectoryMember> {
    return this.http.get<DirectoryMember>(`${this.API_URL}/users/${userId}/profile`);
  }

  updateMyParcours(payload: ParcoursUpdateRequest): Observable<DirectoryMember> {
    return this.http.put<DirectoryMember>(`${this.API_URL}/users/me/parcours`, payload);
  }
}
