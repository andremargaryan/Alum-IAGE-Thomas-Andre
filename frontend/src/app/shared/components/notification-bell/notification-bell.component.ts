import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ForumService } from '../../../core/services/forum.service';
import { NotificationService } from '../../../core/services/notification.service';
import { NotificationItem } from '../../../models/notification.model';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [],
  templateUrl: './notification-bell.component.html',
  styleUrl: './notification-bell.component.scss'
})
export class NotificationBellComponent {
  readonly notificationService = inject(NotificationService);
  private readonly authService = inject(AuthService);
  private readonly forumService = inject(ForumService);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly isOpen = signal(false);

  toggleDropdown(event: MouseEvent): void {
    event.stopPropagation();
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.notificationService.loadNotifications(true);
    }
  }

  onSelectNotification(notif: NotificationItem): void {
    if (!notif.isRead) {
      this.notificationService.markAsRead(notif.notifId);
    }
    this.isOpen.set(false);
    this.navigateToTarget(notif);
  }

  private navigateToTarget(notif: NotificationItem): void {
    if (notif.type === 'ORGANIZER_REQUEST') {
      if (this.authService.hasRole(['ADMIN'])) {
        this.router.navigate(['/admin']);
      }
      return;
    }

    if (notif.type === 'ROLE_CHANGE') {
      this.router.navigate(['/mon-compte']);
      return;
    }

    if (notif.type === 'EVENT_DELETED') {
      this.router.navigate(['/events']);
      return;
    }

    if (notif.type.startsWith('EVENT_')) {
      if (notif.postId !== null) {
        this.router.navigate(['/events'], { queryParams: { eventId: notif.postId } });
      } else {
        this.router.navigate(['/events']);
      }
      return;
    }

    if (notif.postId !== null) {
      this.forumService.getPostById(notif.postId).subscribe({
        next: () => {
          this.router.navigate(['/forum'], { queryParams: { postId: notif.postId } });
        },
        error: () => {
          this.router.navigate(['/events'], { queryParams: { eventId: notif.postId } });
        }
      });
    }
  }

  onMarkAllRead(): void {
    this.notificationService.markAllAsRead();
  }

  formatRelativeDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '';

    const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSeconds < 60) return "À l'instant";

    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `Il y a ${diffMinutes} min`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `Il y a ${diffHours} h`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `Il y a ${diffDays} j`;

    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short'
    }).format(date);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }
}
