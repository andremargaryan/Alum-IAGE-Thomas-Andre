import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { Role } from '../../models/auth.model';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss'
})
export class AccountComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  prenom = '';
  nom = '';
  email = '';
  ville = '';
  motDePasse = '';
  confirmPassword = '';
  requestMessage = '';

  readonly loadingProfile = signal(false);
  readonly savingProfile = signal(false);
  readonly requestingOrganizer = signal(false);
  readonly profileSuccess = signal<string | null>(null);
  readonly profileError = signal<string | null>(null);
  readonly statusMessage = signal<{ text: string; type: 'success' | 'error' } | null>(null);

  readonly roleLabel = computed(() => {
    const role: Role | null = this.authService.userRole();
    switch (role) {
      case 'ORGANISATEUR':
        return 'Organisateur';
      case 'ADMIN':
        return 'Administrateur';
      case 'ETUDIANT':
      default:
        return 'Étudiant';
    }
  });

  ngOnInit(): void {
    this.syncFormFromCurrentUser();
    this.loadingProfile.set(true);
    this.authService.refreshCurrentUser().subscribe({
      next: () => {
        this.syncFormFromCurrentUser();
        this.loadingProfile.set(false);
      },
      error: () => {
        this.loadingProfile.set(false);
      }
    });
  }

  onSaveProfile(): void {
    this.profileSuccess.set(null);
    this.profileError.set(null);

    if (!this.prenom.trim() || !this.nom.trim() || !this.email.trim()) {
      this.profileError.set('Le prénom, le nom et l’adresse email sont obligatoires.');
      return;
    }

    if (this.motDePasse) {
      if (this.motDePasse.length < 6) {
        this.profileError.set('Le nouveau mot de passe doit contenir au moins 6 caractères.');
        return;
      }
      if (this.motDePasse !== this.confirmPassword) {
        this.profileError.set('Les deux mots de passe ne correspondent pas.');
        return;
      }
    }

    this.savingProfile.set(true);

    this.authService
      .updateProfile({
        prenom: this.prenom.trim(),
        nom: this.nom.trim(),
        email: this.email.trim(),
        ville: this.ville.trim() || null,
        motDePasse: this.motDePasse ? this.motDePasse : undefined
      })
      .subscribe({
        next: (updated) => {
          this.savingProfile.set(false);
          this.prenom = updated.prenom;
          this.nom = updated.nom;
          this.email = updated.email;
          this.ville = updated.ville ?? '';
          this.motDePasse = '';
          this.confirmPassword = '';
          this.profileSuccess.set('Vos informations ont bien été mises à jour.');
        },
        error: (err) => {
          this.savingProfile.set(false);
          this.profileError.set(
            this.extractErrorMessage(err) || 'Impossible de mettre à jour votre profil.'
          );
        }
      });
  }

  onRequestOrganizer(): void {
    this.statusMessage.set(null);
    this.requestingOrganizer.set(true);

    this.authService.requestOrganizer(this.requestMessage).subscribe({
      next: () => {
        this.requestingOrganizer.set(false);
        this.requestMessage = '';
        this.notificationService.loadNotifications(true);
        this.statusMessage.set({
          type: 'success',
          text: 'Votre demande pour devenir Organisateur a été envoyée aux administrateurs.'
        });
      },
      error: (err) => {
        this.requestingOrganizer.set(false);
        this.statusMessage.set({
          type: 'error',
          text: this.extractErrorMessage(err) || 'Impossible d’envoyer votre demande.'
        });
      }
    });
  }

  private syncFormFromCurrentUser(): void {
    const user = this.authService.currentUser();
    if (!user) return;
    this.prenom = user.prenom;
    this.nom = user.nom;
    this.email = user.email;
    this.ville = user.ville ?? '';
  }

  private extractErrorMessage(err: unknown): string | null {
    const e = err as { error?: unknown };
    if (typeof e?.error === 'string' && e.error.trim()) {
      return e.error;
    }
    const obj = e?.error as { message?: string; error?: string } | undefined;
    return obj?.message || obj?.error || null;
  }
}
