import { Injectable, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';

export interface FavoriResponse {
  postId: number;
  favori: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class FavoriService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly API_URL = 'http://localhost:8080/api';

  readonly favoriteIds = signal<Set<number>>(new Set());
  readonly pendingIds = signal<Set<number>>(new Set());

  constructor() {
    effect(() => {
      if (this.authService.isLoggedIn()) {
        this.loadFavorites();
      } else {
        this.favoriteIds.set(new Set());
      }
    });
  }

  loadFavorites(): void {
    if (!this.authService.isLoggedIn()) return;
    this.http.get<number[]>(`${this.API_URL}/favorites`).subscribe({
      next: (ids) => {
        this.favoriteIds.set(new Set(ids ?? []));
      },
      error: () => {}
    });
  }

  isFavorite(postId: number): boolean {
    return this.favoriteIds().has(postId);
  }

  isPending(postId: number): boolean {
    return this.pendingIds().has(postId);
  }

  toggleFavorite(postId: number): void {
    if (this.isPending(postId)) return;

    this.pendingIds.update((set) => {
      const next = new Set(set);
      next.add(postId);
      return next;
    });

    this.http.post<FavoriResponse>(`${this.API_URL}/posts/${postId}/favorite`, {}).subscribe({
      next: (res) => {
        this.favoriteIds.update((set) => {
          const next = new Set(set);
          if (res.favori) {
            next.add(res.postId);
          } else {
            next.delete(res.postId);
          }
          return next;
        });
        this.clearPending(postId);
      },
      error: () => {
        this.clearPending(postId);
      }
    });
  }

  private clearPending(postId: number): void {
    this.pendingIds.update((set) => {
      const next = new Set(set);
      next.delete(postId);
      return next;
    });
  }
}
