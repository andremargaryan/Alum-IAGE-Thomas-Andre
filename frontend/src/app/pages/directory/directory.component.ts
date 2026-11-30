import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DirectoryService } from '../../core/services/directory.service';
import { UserProfileModalService } from '../../core/services/user-profile-modal.service';
import { Role } from '../../models/auth.model';
import { DirectoryMember } from '../../models/directory.model';

@Component({
  selector: 'app-directory',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './directory.component.html',
  styleUrl: './directory.component.scss'
})
export class DirectoryComponent implements OnInit {
  private readonly directoryService = inject(DirectoryService);
  private readonly profileModalService = inject(UserProfileModalService);

  readonly members = signal<DirectoryMember[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly quickSearch = signal('');
  readonly selectedRole = signal<Role | null>(null);
  readonly copiedUserId = signal<number | null>(null);

  readonly filteredMembers = computed(() => {
    const query = this.quickSearch().trim().toLowerCase();
    const roleFilter = this.selectedRole();

    return this.members().filter((m) => {
      if (roleFilter !== null && m.role !== roleFilter) {
        return false;
      }
      if (!query) {
        return true;
      }

      const fullName = `${m.prenom} ${m.nom}`.toLowerCase();
      const reverseName = `${m.nom} ${m.prenom}`.toLowerCase();
      if (
        fullName.includes(query) ||
        reverseName.includes(query) ||
        m.email.toLowerCase().includes(query) ||
        (m.ville ?? '').toLowerCase().includes(query)
      ) {
        return true;
      }

      const matchFormation = m.formations.some(
        (f) =>
          f.intitule.toLowerCase().includes(query) ||
          f.etablissement.toLowerCase().includes(query) ||
          String(f.anneeDebut).includes(query) ||
          (f.anneeFin !== null && String(f.anneeFin).includes(query))
      );
      if (matchFormation) return true;

      return m.experiences.some(
        (e) =>
          e.poste.toLowerCase().includes(query) ||
          e.entreprise.toLowerCase().includes(query) ||
          (e.retourExperience ?? '').toLowerCase().includes(query) ||
          String(e.anneeDebut).includes(query) ||
          (e.anneeFin !== null && String(e.anneeFin).includes(query))
      );
    });
  });

  readonly hasActiveFilters = computed(
    () => this.quickSearch().trim().length > 0 || this.selectedRole() !== null
  );

  ngOnInit(): void {
    this.loadDirectory();
  }

  loadDirectory(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.directoryService.getDirectory().subscribe({
      next: (list) => {
        this.members.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          err?.error?.message || "Impossible de charger l'annuaire des membres."
        );
      }
    });
  }

  selectRole(role: Role | null): void {
    this.selectedRole.set(role);
  }

  resetFilters(): void {
    this.quickSearch.set('');
    this.selectedRole.set(null);
  }

  openProfile(userId: number): void {
    this.profileModalService.open(userId);
  }

  copyEmail(event: MouseEvent, member: DirectoryMember): void {
    event.stopPropagation();
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(member.email).then(() => {
      this.copiedUserId.set(member.id);
      setTimeout(() => {
        if (this.copiedUserId() === member.id) {
          this.copiedUserId.set(null);
        }
      }, 2000);
    });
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
}
