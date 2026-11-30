import { Injectable, inject, signal } from '@angular/core';
import { DirectoryMember } from '../../models/directory.model';
import { DirectoryService } from './directory.service';

@Injectable({
  providedIn: 'root'
})
export class UserProfileModalService {
  private readonly directoryService = inject(DirectoryService);

  readonly isOpen = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly member = signal<DirectoryMember | null>(null);

  open(userId: number): void {
    if (!userId) return;
    this.isOpen.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.member.set(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    this.directoryService.getUserProfile(userId).subscribe({
      next: (profile) => {
        this.member.set(profile);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(
          err?.error?.message || 'Impossible de charger la fiche profil de ce membre.'
        );
      }
    });
  }

  close(): void {
    this.isOpen.set(false);
    this.loading.set(false);
    this.error.set(null);
    this.member.set(null);
  }
}
