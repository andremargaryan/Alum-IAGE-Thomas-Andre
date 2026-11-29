import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { Role, UserProfile } from '../../models/auth.model';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss'
})
export class AdminComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  readonly activeTab = signal<'requests' | 'users'>('requests');
  readonly currentAdminId = computed(() => this.authService.currentUser()?.userId ?? null);

  // Demandes Organisateur
  readonly requests = signal<UserProfile[]>([]);
  readonly loadingRequests = signal(true);
  readonly pendingUserIds = signal<Set<number>>(new Set());
  readonly errorMessage = signal<string | null>(null);
  readonly feedbackMessage = signal<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Gestion des utilisateurs (modification de rôle uniquement)
  readonly users = signal<UserProfile[]>([]);
  readonly loadingUsers = signal(true);
  readonly searchQuery = signal('');
  readonly roleDrafts = signal<Record<number, Role>>({});
  readonly savingRoleUserIds = signal<Set<number>>(new Set());

  readonly filteredUsers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const all = this.users();
    if (!q) return all;
    return all.filter(
      (u) =>
        u.prenom.toLowerCase().includes(q) ||
        u.nom.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.ville ?? '').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadRequests();
    this.loadUsers();
  }

  setTab(tab: 'requests' | 'users'): void {
    this.activeTab.set(tab);
    this.feedbackMessage.set(null);
  }

  loadRequests(): void {
    this.loadingRequests.set(true);
    this.errorMessage.set(null);

    this.adminService.getOrganizerRequests().subscribe({
      next: (list) => {
        this.requests.set(list);
        this.loadingRequests.set(false);
      },
      error: (err) => {
        this.loadingRequests.set(false);
        this.errorMessage.set(
          this.extractErrorMessage(err) || 'Impossible de charger les demandes en attente.'
        );
      }
    });
  }

  loadUsers(): void {
    this.loadingUsers.set(true);

    this.adminService.getAllUsers().subscribe({
      next: (list) => {
        this.users.set(list);
        const drafts: Record<number, Role> = {};
        for (const u of list) {
          drafts[u.id] = u.role;
        }
        this.roleDrafts.set(drafts);
        this.loadingUsers.set(false);
      },
      error: (err) => {
        this.loadingUsers.set(false);
        this.errorMessage.set(
          this.extractErrorMessage(err) || 'Impossible de charger la liste des utilisateurs.'
        );
      }
    });
  }

  isPending(userId: number): boolean {
    return this.pendingUserIds().has(userId);
  }

  isSavingRole(userId: number): boolean {
    return this.savingRoleUserIds().has(userId);
  }

  isSelf(user: UserProfile): boolean {
    return this.currentAdminId() !== null && this.currentAdminId() === user.id;
  }

  getDraftRole(user: UserProfile): Role {
    return this.roleDrafts()[user.id] ?? user.role;
  }

  onDraftRoleChange(userId: number, role: Role): void {
    this.roleDrafts.update((map) => ({ ...map, [userId]: role }));
  }

  onApprove(user: UserProfile): void {
    if (this.isPending(user.id)) return;
    this.setPending(user.id, true);
    this.feedbackMessage.set(null);

    this.adminService.approveOrganizerRequest(user.id).subscribe({
      next: (updated) => {
        this.requests.update((list) => list.filter((u) => u.id !== user.id));
        this.users.update((list) => list.map((u) => (u.id === user.id ? updated : u)));
        this.roleDrafts.update((map) => ({ ...map, [user.id]: updated.role }));
        this.setPending(user.id, false);
        this.feedbackMessage.set({
          type: 'success',
          text: `${user.prenom} ${user.nom} a été promu Organisateur.`
        });
        this.notificationService.loadNotifications(true);
      },
      error: (err) => {
        this.setPending(user.id, false);
        this.feedbackMessage.set({
          type: 'error',
          text: this.extractErrorMessage(err) || 'Impossible de valider la demande.'
        });
      }
    });
  }

  onReject(user: UserProfile): void {
    if (this.isPending(user.id)) return;
    this.setPending(user.id, true);
    this.feedbackMessage.set(null);

    this.adminService.rejectOrganizerRequest(user.id).subscribe({
      next: (updated) => {
        this.requests.update((list) => list.filter((u) => u.id !== user.id));
        this.users.update((list) => list.map((u) => (u.id === user.id ? updated : u)));
        this.setPending(user.id, false);
        this.feedbackMessage.set({
          type: 'info',
          text: `La demande de ${user.prenom} ${user.nom} a été refusée.`
        });
        this.notificationService.loadNotifications(true);
      },
      error: (err) => {
        this.setPending(user.id, false);
        this.feedbackMessage.set({
          type: 'error',
          text: this.extractErrorMessage(err) || 'Impossible de refuser la demande.'
        });
      }
    });
  }

  onSaveUserRole(user: UserProfile): void {
    const newRole = this.getDraftRole(user);
    if (this.isSelf(user) || newRole === user.role || this.isSavingRole(user.id)) {
      return;
    }

    this.setSavingRole(user.id, true);
    this.feedbackMessage.set(null);

    this.adminService.updateUser(user.id, { role: newRole }).subscribe({
      next: (updated) => {
        this.setSavingRole(user.id, false);
        this.users.update((list) => list.map((u) => (u.id === updated.id ? updated : u)));
        this.roleDrafts.update((map) => ({ ...map, [updated.id]: updated.role }));
        if (updated.demandeOrganisateur !== 'PENDING') {
          this.requests.update((list) => list.filter((u) => u.id !== updated.id));
        }
        this.notificationService.loadNotifications(true);
        this.feedbackMessage.set({
          type: 'success',
          text: `Le rôle de ${updated.prenom} ${updated.nom} est désormais ${this.getRoleLabel(updated.role)}.`
        });
      },
      error: (err) => {
        this.setSavingRole(user.id, false);
        this.roleDrafts.update((map) => ({ ...map, [user.id]: user.role }));
        this.feedbackMessage.set({
          type: 'error',
          text: this.extractErrorMessage(err) || 'Impossible de modifier le rôle.'
        });
      }
    });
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

  private setPending(userId: number, pending: boolean): void {
    this.pendingUserIds.update((set) => {
      const next = new Set(set);
      if (pending) {
        next.add(userId);
      } else {
        next.delete(userId);
      }
      return next;
    });
  }

  private setSavingRole(userId: number, saving: boolean): void {
    this.savingRoleUserIds.update((set) => {
      const next = new Set(set);
      if (saving) {
        next.add(userId);
      } else {
        next.delete(userId);
      }
      return next;
    });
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
