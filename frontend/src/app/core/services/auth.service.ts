import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import {
  AuthResponse,
  DemandeOrganisateur,
  LoginRequest,
  RegisterRequest,
  Role,
  UpdateProfileRequest,
  UserProfile
} from '../../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly HOST_URL = 'http://localhost:8080';
  private readonly STORAGE_KEY = 'alumni_auth';

  private readonly currentUserSignal = signal<AuthResponse | null>(this.loadFromStorage());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUserSignal() !== null);
  readonly userRole = computed<Role | null>(() => this.currentUserSignal()?.role ?? null);
  readonly demandeOrganisateur = computed<DemandeOrganisateur>(
    () => this.currentUserSignal()?.demandeOrganisateur ?? 'NONE'
  );

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.HOST_URL}/api/auth/login`, credentials).pipe(
      tap((response) => {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(response));
        this.currentUserSignal.set(response);
      })
    );
  }

  register(payload: RegisterRequest): Observable<unknown> {
    return this.http.post(`${this.HOST_URL}/users`, payload);
  }

  refreshCurrentUser(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.HOST_URL}/users/me`).pipe(
      tap((profile) => this.syncFromProfile(profile))
    );
  }

  updateProfile(payload: UpdateProfileRequest): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.HOST_URL}/users/me`, payload).pipe(
      tap((profile) => this.syncFromProfile(profile))
    );
  }

  requestOrganizer(message?: string): Observable<UserProfile> {
    const trimmed = message?.trim();
    return this.http
      .post<UserProfile>(`${this.HOST_URL}/users/me/request-organizer`, {
        message: trimmed || null
      })
      .pipe(tap((profile) => this.syncFromProfile(profile)));
  }

  logout(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.currentUserSignal.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.currentUserSignal()?.token ?? null;
  }

  hasRole(roles: Role[]): boolean {
    const role = this.userRole();
    return role !== null && roles.includes(role);
  }

  private syncFromProfile(profile: UserProfile): void {
    const current = this.currentUserSignal();
    if (!current) return;
    const updated: AuthResponse = {
      ...current,
      userId: profile.id,
      prenom: profile.prenom,
      nom: profile.nom,
      email: profile.email,
      ville: profile.ville,
      role: profile.role,
      demandeOrganisateur: profile.demandeOrganisateur,
      messageDemandeOrganisateur: profile.messageDemandeOrganisateur ?? null
    };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));
    this.currentUserSignal.set(updated);
  }

  private loadFromStorage(): AuthResponse | null {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthResponse;
    } catch {
      localStorage.removeItem(this.STORAGE_KEY);
      return null;
    }
  }
}