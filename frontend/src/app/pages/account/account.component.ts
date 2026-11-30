import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { DirectoryService } from '../../core/services/directory.service';
import { NotificationService } from '../../core/services/notification.service';
import { Role } from '../../models/auth.model';
import {
  DirectorySuggestions,
  UserExperienceItem,
  UserFormationItem
} from '../../models/directory.model';

interface FormationDraft {
  intitule: string;
  etablissement: string;
  anneeDebut: number | null;
  anneeFin: number | null;
}

interface ExperienceDraft {
  poste: string;
  entreprise: string;
  anneeDebut: number | null;
  anneeFin: number | null;
  retourExperience: string;
}

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss'
})
export class AccountComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly directoryService = inject(DirectoryService);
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

  // Parcours (Formations & Expériences)
  readonly loadingParcours = signal(true);
  readonly savingParcours = signal(false);
  readonly parcoursSuccess = signal<string | null>(null);
  readonly parcoursError = signal<string | null>(null);
  readonly showEmptyReminder = signal(false);

  formations: FormationDraft[] = [];
  experiences: ExperienceDraft[] = [];

  readonly suggestions = signal<DirectorySuggestions>({
    formations: [],
    etablissements: [],
    postes: [],
    entreprises: []
  });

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
        this.loadMyParcours();
      },
      error: () => {
        this.loadingProfile.set(false);
        this.loadMyParcours();
      }
    });

    this.directoryService.getSuggestions().subscribe({
      next: (s) => this.suggestions.set(s),
      error: () => {}
    });
  }

  loadMyParcours(): void {
    const userId = this.authService.currentUser()?.userId;
    if (!userId) {
      this.loadingParcours.set(false);
      return;
    }

    this.loadingParcours.set(true);
    this.directoryService.getUserProfile(userId).subscribe({
      next: (profile) => {
        this.formations = profile.formations.map((f: UserFormationItem) => ({
          intitule: f.intitule,
          etablissement: f.etablissement,
          anneeDebut: f.anneeDebut,
          anneeFin: f.anneeFin
        }));
        this.experiences = profile.experiences.map((e: UserExperienceItem) => ({
          poste: e.poste,
          entreprise: e.entreprise,
          anneeDebut: e.anneeDebut,
          anneeFin: e.anneeFin,
          retourExperience: e.retourExperience ?? ''
        }));
        this.showEmptyReminder.set(
          this.formations.length === 0 && this.experiences.length === 0
        );
        this.loadingParcours.set(false);
      },
      error: () => {
        this.loadingParcours.set(false);
      }
    });
  }

  addFormation(): void {
    this.parcoursSuccess.set(null);
    this.parcoursError.set(null);
    this.formations.push({
      intitule: '',
      etablissement: '',
      anneeDebut: new Date().getFullYear(),
      anneeFin: null
    });
  }

  removeFormation(index: number): void {
    this.formations.splice(index, 1);
  }

  addExperience(): void {
    this.parcoursSuccess.set(null);
    this.parcoursError.set(null);
    this.experiences.push({
      poste: '',
      entreprise: '',
      anneeDebut: new Date().getFullYear(),
      anneeFin: null,
      retourExperience: ''
    });
  }

  removeExperience(index: number): void {
    this.experiences.splice(index, 1);
  }

  onSaveParcours(): void {
    this.parcoursSuccess.set(null);
    this.parcoursError.set(null);

    for (const f of this.formations) {
      if (!f.intitule.trim() || !f.etablissement.trim() || !f.anneeDebut) {
        this.parcoursError.set(
          'Chaque formation doit comporter un intitulé, un établissement et une année de début.'
        );
        return;
      }
      if (f.anneeFin !== null && f.anneeFin < f.anneeDebut) {
        this.parcoursError.set(
          `Formation « ${f.intitule} » : l'année de fin ne peut pas précéder l'année de début.`
        );
        return;
      }
    }

    for (const e of this.experiences) {
      if (!e.poste.trim() || !e.entreprise.trim() || !e.anneeDebut) {
        this.parcoursError.set(
          'Chaque expérience doit comporter un poste, une entreprise et une année de début.'
        );
        return;
      }
      if (e.anneeFin !== null && e.anneeFin < e.anneeDebut) {
        this.parcoursError.set(
          `Expérience « ${e.poste} » : l'année de fin ne peut pas précéder l'année de début.`
        );
        return;
      }
    }

    this.savingParcours.set(true);

    this.directoryService
      .updateMyParcours({
        formations: this.formations.map((f) => ({
          intitule: f.intitule.trim(),
          etablissement: f.etablissement.trim(),
          anneeDebut: Number(f.anneeDebut),
          anneeFin: f.anneeFin ? Number(f.anneeFin) : null
        })),
        experiences: this.experiences.map((e) => ({
          poste: e.poste.trim(),
          entreprise: e.entreprise.trim(),
          anneeDebut: Number(e.anneeDebut),
          anneeFin: e.anneeFin ? Number(e.anneeFin) : null,
          retourExperience: e.retourExperience.trim() || null
        }))
      })
      .subscribe({
        next: (updated) => {
          this.savingParcours.set(false);
          this.formations = updated.formations.map((f) => ({
            intitule: f.intitule,
            etablissement: f.etablissement,
            anneeDebut: f.anneeDebut,
            anneeFin: f.anneeFin
          }));
          this.experiences = updated.experiences.map((e) => ({
            poste: e.poste,
            entreprise: e.entreprise,
            anneeDebut: e.anneeDebut,
            anneeFin: e.anneeFin,
            retourExperience: e.retourExperience ?? ''
          }));
          this.showEmptyReminder.set(
            this.formations.length === 0 && this.experiences.length === 0
          );
          this.parcoursSuccess.set(
            "Votre parcours a bien été enregistré et mis à jour dans l'annuaire !"
          );
          this.notificationService.loadNotifications(true);
          this.directoryService.getSuggestions().subscribe({
            next: (s) => this.suggestions.set(s),
            error: () => {}
          });
        },
        error: (err) => {
          this.savingParcours.set(false);
          this.parcoursError.set(
            this.extractErrorMessage(err) || 'Impossible d’enregistrer votre parcours.'
          );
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
