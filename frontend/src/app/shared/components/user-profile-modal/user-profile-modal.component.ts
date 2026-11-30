import { Component, HostListener, inject, signal } from '@angular/core';
import { UserProfileModalService } from '../../../core/services/user-profile-modal.service';
import { Role } from '../../../models/auth.model';

@Component({
  selector: 'app-user-profile-modal',
  standalone: true,
  imports: [],
  templateUrl: './user-profile-modal.component.html',
  styleUrl: './user-profile-modal.component.scss'
})
export class UserProfileModalComponent {
  readonly modalService = inject(UserProfileModalService);
  readonly copiedEmail = signal(false);

  close(): void {
    this.copiedEmail.set(false);
    this.modalService.close();
  }

  getInitials(prenom: string, nom: string): string {
    const p = prenom?.trim()[0] ?? '';
    const n = nom?.trim()[0] ?? '';
    return (p + n).toUpperCase() || '?';
  }

  getRoleLabel(role: Role): string {
    switch (role) {
      case 'ADMIN':
        return 'Administrateur';
      case 'ORGANISATEUR':
        return 'Organisateur';
      case 'ETUDIANT':
      default:
        return 'Étudiant';
    }
  }

  formatYears(debut: number, fin: number | null, ongoingLabel = 'En cours'): string {
    return fin ? `${debut} – ${fin}` : `${debut} – ${ongoingLabel}`;
  }

  copyEmail(email: string): void {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(email).then(() => {
      this.copiedEmail.set(true);
      setTimeout(() => this.copiedEmail.set(false), 2000);
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalService.isOpen()) {
      this.close();
    }
  }
}
