import { Injectable, OnDestroy, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from './auth.service';
import { NotificationItem, NotificationsFeed } from '../../models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly API_URL = 'http://localhost:8080/api/notifications';
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private navSub: Subscription | null = null;

  readonly notifications = signal<NotificationItem[]>([]);
  readonly unreadCount = signal<number>(0);
  readonly loading = signal<boolean>(false);

  constructor() {
    this.navSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        if (this.authService.isLoggedIn()) {
          this.loadNotifications(true);
        }
      });

    effect(() => {
      const loggedIn = this.authService.isLoggedIn();
      if (loggedIn) {
        this.loadNotifications();
        this.startPolling();
      } else {
        this.stopPolling();
        this.notifications.set([]);
        this.unreadCount.set(0);
      }
    });
  }

  ngOnDestroy(): void {
    this.stopPolling();
    this.navSub?.unsubscribe();
  }

  loadNotifications(silent = false): void {
    if (!this.authService.isLoggedIn()) return;
    if (!silent) {
      this.loading.set(true);
    }

    this.http.get<NotificationsFeed>(this.API_URL).subscribe({
      next: (feed) => {
        this.notifications.set(feed.notifications ?? []);
        this.unreadCount.set(feed.unreadCount ?? 0);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  markAsRead(notifId: number): void {
    const target = this.notifications().find((n) => n.notifId === notifId);
    if (!target || target.isRead) return;

    this.notifications.update((list) =>
      list.map((n) => (n.notifId === notifId ? { ...n, isRead: true } : n))
    );
    this.unreadCount.update((c) => Math.max(0, c - 1));

    this.http.put<void>(`${this.API_URL}/${notifId}/read`, {}).subscribe({
      error: () => this.loadNotifications(true)
    });
  }

  markAllAsRead(): void {
    if (this.unreadCount() === 0) return;

    this.notifications.update((list) => list.map((n) => ({ ...n, isRead: true })));
    this.unreadCount.set(0);

    this.http.put<void>(`${this.API_URL}/read-all`, {}).subscribe({
      error: () => this.loadNotifications(true)
    });
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      this.loadNotifications(true);
    }, 30000);
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
