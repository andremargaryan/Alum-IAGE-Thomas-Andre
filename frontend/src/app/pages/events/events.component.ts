import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { EventService } from '../../core/services/event.service';
import { FavoriService } from '../../core/services/favori.service';
import { NotificationService } from '../../core/services/notification.service';
import {
  EventCategory,
  EventItem,
  InscriptionStatus,
  ParticipantsResponse
} from '../../models/event.model';

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './events.component.html',
  styleUrl: './events.component.scss'
})
export class EventsComponent implements OnInit {
  private readonly eventService = inject(EventService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  readonly favoriService = inject(FavoriService);
  private readonly route = inject(ActivatedRoute);

  aVenir = true;

  readonly canCreateEvent = computed(() => this.authService.hasRole(['ORGANISATEUR', 'ADMIN']));

  readonly events = signal<EventItem[]>([]);
  readonly categories = signal<EventCategory[]>([]);
  readonly selectedCategoryId = signal<number | null>(null);
  readonly onlyMyInscriptions = signal(false);
  readonly quickSearch = signal('');

  readonly filteredEvents = computed(() => {
    const catId = this.selectedCategoryId();
    const myOnly = this.onlyMyInscriptions();
    const query = this.quickSearch().trim().toLowerCase();
    const inscriptions = this.inscriptionsByEvent();

    return this.events().filter((event) => {
      if (catId !== null && event.categorieId !== catId) {
        return false;
      }
      if (myOnly) {
        const status = inscriptions[event.id]?.statut;
        if (status !== 'INSCRIT' && status !== 'EN_ATTENTE') {
          return false;
        }
      }
      if (query) {
        const matchTitre = event.titre.toLowerCase().includes(query);
        const matchLieu = (event.lieu ?? '').toLowerCase().includes(query);
        const matchAdresse = (event.adresse ?? '').toLowerCase().includes(query);
        if (!matchTitre && !matchLieu && !matchAdresse) {
          return false;
        }
      }
      return true;
    });
  });

  readonly inscriptionsByEvent = signal<Record<number, InscriptionStatus>>({});
  readonly participantsByEvent = signal<Record<number, ParticipantsResponse>>({});
  readonly openParticipantsIds = signal<Set<number>>(new Set());
  readonly loadingParticipantsIds = signal<Set<number>>(new Set());
  readonly pendingEventIds = signal<Set<number>>(new Set());

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly pageSuccessMessage = signal<string | null>(null);
  readonly highlightedEventId = signal<number | null>(null);
  readonly feedbackMessage = signal<{ eventId: number; text: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Modale création / modification d'événement
  readonly showEventModal = signal(false);
  readonly modalMode = signal<'create' | 'edit'>('create');
  readonly editingEventId = signal<number | null>(null);
  readonly savingEvent = signal(false);
  readonly modalError = signal<string | null>(null);

  formTitre = '';
  formCategorieId: number | null = null;
  formDateEvenement = '';
  formLieu = '';
  formAdresse = '';
  formCapaciteMax: number | null = null;
  formDescription = '';

  // Modale confirmation suppression
  readonly deletingEvent = signal<EventItem | null>(null);
  readonly deletingInProgress = signal(false);
  readonly deleteError = signal<string | null>(null);

  readonly hasActiveFilters = computed(
    () =>
      this.quickSearch().trim().length > 0 ||
      this.selectedCategoryId() !== null ||
      this.onlyMyInscriptions() ||
      !this.aVenir
  );

  ngOnInit(): void {
    this.authService.refreshCurrentUser().subscribe({ error: () => {} });
    this.loadEvents();
    this.loadCategories();

    this.route.queryParams.subscribe((params) => {
      const rawId = params['eventId'];
      const eventId = rawId ? Number(rawId) : null;
      if (eventId && !Number.isNaN(eventId)) {
        this.highlightedEventId.set(eventId);
        this.quickSearch.set('');
        this.selectedCategoryId.set(null);
        this.onlyMyInscriptions.set(false);
        if (!this.loading()) {
          this.ensureEventVisibleAndScroll(eventId);
        }
      }
    });
  }

  isMyEvent(event: EventItem): boolean {
    const userId = this.authService.currentUser()?.userId;
    return userId !== undefined && event.auteurId === userId;
  }

  canManageEvent(event: EventItem): boolean {
    const role = this.authService.userRole();
    if (role === 'ADMIN') return true;
    return role === 'ORGANISATEUR' && this.isMyEvent(event);
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId.set(categoryId);
  }

  toggleMyInscriptions(): void {
    this.onlyMyInscriptions.update((v) => !v);
  }

  openCreateModal(): void {
    this.modalMode.set('create');
    this.editingEventId.set(null);
    this.modalError.set(null);
    this.pageSuccessMessage.set(null);
    this.formTitre = '';
    this.formCategorieId = this.categories()[0]?.id ?? null;
    this.formDateEvenement = '';
    this.formLieu = '';
    this.formAdresse = '';
    this.formCapaciteMax = null;
    this.formDescription = '';
    this.showEventModal.set(true);

    if (this.categories().length === 0) {
      this.loadCategories();
    }
  }

  openEditModal(event: EventItem): void {
    this.modalMode.set('edit');
    this.editingEventId.set(event.id);
    this.modalError.set(null);
    this.pageSuccessMessage.set(null);
    this.formTitre = event.titre;
    this.formCategorieId = event.categorieId;
    this.formDateEvenement = this.toDateTimeLocalValue(event.dateEvenement);
    this.formLieu = event.lieu ?? '';
    this.formAdresse = event.adresse ?? '';
    this.formCapaciteMax = event.capaciteMax;
    this.formDescription = event.description;
    this.showEventModal.set(true);

    if (this.categories().length === 0) {
      this.loadCategories();
    }
  }

  closeEventModal(): void {
    if (this.savingEvent()) return;
    this.showEventModal.set(false);
  }

  onSubmitEventModal(): void {
    this.modalError.set(null);

    if (
      !this.formTitre.trim() ||
      !this.formDescription.trim() ||
      !this.formCategorieId ||
      !this.formDateEvenement ||
      !this.formLieu.trim() ||
      !this.formAdresse.trim()
    ) {
      this.modalError.set('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    const parsedDate = new Date(this.formDateEvenement);
    if (Number.isNaN(parsedDate.getTime())) {
      this.modalError.set('Date d’événement invalide.');
      return;
    }

    if (this.modalMode() === 'create' && parsedDate.getTime() <= Date.now()) {
      this.modalError.set('La date de l’événement doit être dans le futur.');
      return;
    }

    if (this.formCapaciteMax !== null && this.formCapaciteMax <= 0) {
      this.modalError.set('La capacité maximale doit être un nombre positif.');
      return;
    }

    const isoDate =
      this.formDateEvenement.length === 16
        ? `${this.formDateEvenement}:00`
        : this.formDateEvenement;

    const payload = {
      titre: this.formTitre.trim(),
      description: this.formDescription.trim(),
      categorieId: Number(this.formCategorieId),
      dateEvenement: isoDate,
      lieu: this.formLieu.trim(),
      adresse: this.formAdresse.trim(),
      capaciteMax: this.formCapaciteMax ? Number(this.formCapaciteMax) : null
    };

    this.savingEvent.set(true);

    if (this.modalMode() === 'create') {
      this.eventService.createEvent(payload).subscribe({
        next: (created) => {
          this.savingEvent.set(false);
          this.showEventModal.set(false);
          this.pageSuccessMessage.set(`L'événement « ${created.titre} » a été créé avec succès.`);
          this.loadEvents();
        },
        error: (err) => {
          this.savingEvent.set(false);
          this.modalError.set(
            this.extractErrorMessage(err) || 'Impossible de créer l’événement.'
          );
        }
      });
    } else {
      const eventId = this.editingEventId();
      if (eventId === null) return;

      this.eventService.updateEvent(eventId, payload).subscribe({
        next: (updated) => {
          this.savingEvent.set(false);
          this.showEventModal.set(false);
          this.pageSuccessMessage.set(`L'événement « ${updated.titre} » a été mis à jour.`);
          this.loadEvents();
          this.notificationService.loadNotifications(true);
        },
        error: (err) => {
          this.savingEvent.set(false);
          this.modalError.set(
            this.extractErrorMessage(err) || 'Impossible de modifier l’événement.'
          );
        }
      });
    }
  }

  openDeleteModal(event: EventItem): void {
    this.deleteError.set(null);
    this.pageSuccessMessage.set(null);
    this.deletingEvent.set(event);
  }

  closeDeleteModal(): void {
    if (this.deletingInProgress()) return;
    this.deletingEvent.set(null);
  }

  onConfirmDelete(): void {
    const target = this.deletingEvent();
    if (!target || this.deletingInProgress()) return;

    this.deletingInProgress.set(true);
    this.deleteError.set(null);

    this.eventService.deleteEvent(target.id).subscribe({
      next: () => {
        this.deletingInProgress.set(false);
        this.deletingEvent.set(null);
        this.pageSuccessMessage.set(`L'événement « ${target.titre} » a été supprimé.`);
        this.events.update((list) => list.filter((e) => e.id !== target.id));
        this.notificationService.loadNotifications(true);
      },
      error: (err) => {
        this.deletingInProgress.set(false);
        this.deleteError.set(
          this.extractErrorMessage(err) || 'Impossible de supprimer cet événement.'
        );
      }
    });
  }

  loadEvents(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.eventService
      .getEvents({
        aVenir: this.aVenir
      })
      .subscribe({
        next: (items) => {
          this.events.set(items);
          this.loading.set(false);
          this.loadMyInscriptions(items);

          const targetId = this.highlightedEventId();
          if (targetId !== null) {
            this.ensureEventVisibleAndScroll(targetId);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(
            this.extractErrorMessage(err) || 'Impossible de charger les événements.'
          );
        }
      });
  }

  onToggleUpcoming(onlyUpcoming: boolean): void {
    if (this.aVenir === onlyUpcoming) return;
    this.aVenir = onlyUpcoming;
    this.loadEvents();
  }

  resetFilters(): void {
    this.quickSearch.set('');
    this.selectedCategoryId.set(null);
    this.onlyMyInscriptions.set(false);
    if (!this.aVenir) {
      this.aVenir = true;
      this.loadEvents();
    }
  }

  getMyStatus(eventId: number): InscriptionStatus | null {
    return this.inscriptionsByEvent()[eventId] ?? null;
  }

  isPending(eventId: number): boolean {
    return this.pendingEventIds().has(eventId);
  }

  isPastEvent(event: EventItem): boolean {
    return new Date(event.dateEvenement).getTime() <= Date.now();
  }

  isClosed(event: EventItem): boolean {
    return event.statut !== 'PUBLIE' || this.isPastEvent(event);
  }

  onRegister(event: EventItem): void {
    if (this.isPending(event.id) || this.isClosed(event)) return;

    this.setPending(event.id, true);
    this.feedbackMessage.set(null);

    this.eventService.registerToEvent(event.id).subscribe({
      next: (status) => {
        this.inscriptionsByEvent.update((map) => ({
          ...map,
          [event.id]: status
        }));
        this.refreshEventAndParticipants(event.id);
        this.notificationService.loadNotifications(true);
        this.setPending(event.id, false);

        if (status.statut === 'EN_ATTENTE') {
          this.feedbackMessage.set({
            eventId: event.id,
            type: 'info',
            text: `Ajouté à la liste d'attente (Position #${status.rang ?? 1}).`
          });
        } else {
          this.feedbackMessage.set({
            eventId: event.id,
            type: 'success',
            text: 'Inscription confirmée !'
          });
        }
      },
      error: (err) => {
        this.setPending(event.id, false);
        this.feedbackMessage.set({
          eventId: event.id,
          type: 'error',
          text: this.extractErrorMessage(err) || "Impossible de finaliser l'inscription."
        });
      }
    });
  }

  onUnregister(event: EventItem): void {
    if (this.isPending(event.id) || this.isClosed(event)) return;

    this.setPending(event.id, true);
    this.feedbackMessage.set(null);

    this.eventService.unregisterFromEvent(event.id).subscribe({
      next: () => {
        this.inscriptionsByEvent.update((map) => ({
          ...map,
          [event.id]: { statut: 'DESINSCRIT', rang: null }
        }));
        this.refreshEventAndParticipants(event.id);
        this.notificationService.loadNotifications(true);
        this.setPending(event.id, false);
        this.feedbackMessage.set({
          eventId: event.id,
          type: 'info',
          text: 'Désinscription enregistrée.'
        });
      },
      error: (err) => {
        this.setPending(event.id, false);
        this.feedbackMessage.set({
          eventId: event.id,
          type: 'error',
          text: this.extractErrorMessage(err) || 'Impossible de vous désinscrire.'
        });
      }
    });
  }

  toggleParticipants(eventId: number): void {
    const currentlyOpen = this.openParticipantsIds().has(eventId);
    this.openParticipantsIds.update((set) => {
      const next = new Set(set);
      if (currentlyOpen) {
        next.delete(eventId);
      } else {
        next.add(eventId);
      }
      return next;
    });

    if (!currentlyOpen) {
      this.fetchParticipants(eventId);
    }
  }

  isParticipantsOpen(eventId: number): boolean {
    return this.openParticipantsIds().has(eventId);
  }

  isParticipantsLoading(eventId: number): boolean {
    return this.loadingParticipantsIds().has(eventId);
  }

  getParticipants(eventId: number): ParticipantsResponse | null {
    return this.participantsByEvent()[eventId] ?? null;
  }

  getGaugeTone(event: EventItem): 'normal' | 'warning' | 'full' | 'unlimited' {
    if (event.capaciteMax === null) return 'unlimited';
    if (event.complet) return 'full';
    if ((event.tauxRemplissage ?? 0) >= 80) return 'warning';
    return 'normal';
  }

  formatDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }

  private toDateTimeLocalValue(isoDate: string): string {
    if (!isoDate) return '';
    return isoDate.slice(0, 16);
  }

  private loadCategories(): void {
    this.eventService.getEventCategories().subscribe({
      next: (cats) => {
        this.categories.set(cats);
        if (this.formCategorieId === null && cats.length > 0) {
          this.formCategorieId = cats[0].id;
        }
      },
      error: () => {}
    });
  }

  private loadMyInscriptions(items: EventItem[]): void {
    if (items.length === 0) {
      this.inscriptionsByEvent.set({});
      return;
    }

    const requests = items.map((item) =>
      this.eventService.getMyInscription(item.id).pipe(
        catchError(() => of<InscriptionStatus>({ statut: null, rang: null }))
      )
    );

    forkJoin(requests).subscribe((statuses) => {
      const map: Record<number, InscriptionStatus> = {};
      items.forEach((item, index) => {
        map[item.id] = statuses[index];
      });
      this.inscriptionsByEvent.set(map);
    });
  }

  private refreshEventAndParticipants(eventId: number): void {
    this.eventService.getEventById(eventId).subscribe({
      next: (updated) => {
        this.events.update((list) =>
          list.map((item) => (item.id === eventId ? updated : item))
        );
      }
    });

    if (this.isParticipantsOpen(eventId)) {
      this.fetchParticipants(eventId);
    }
  }

  private fetchParticipants(eventId: number): void {
    this.loadingParticipantsIds.update((set) => new Set(set).add(eventId));

    this.eventService.getParticipants(eventId).subscribe({
      next: (data) => {
        this.participantsByEvent.update((map) => ({
          ...map,
          [eventId]: data
        }));
        this.loadingParticipantsIds.update((set) => {
          const next = new Set(set);
          next.delete(eventId);
          return next;
        });
      },
      error: () => {
        this.loadingParticipantsIds.update((set) => {
          const next = new Set(set);
          next.delete(eventId);
          return next;
        });
      }
    });
  }

  private ensureEventVisibleAndScroll(eventId: number): void {
    const exists = this.events().some((e) => e.id === eventId);
    if (!exists && this.aVenir) {
      this.aVenir = false;
      this.loadEvents();
      return;
    }
    if (exists) {
      setTimeout(() => {
        const el = document.getElementById(`event-card-${eventId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }

  private setPending(eventId: number, pending: boolean): void {
    this.pendingEventIds.update((set) => {
      const next = new Set(set);
      if (pending) {
        next.add(eventId);
      } else {
        next.delete(eventId);
      }
      return next;
    });
  }

  private extractErrorMessage(err: unknown): string | null {
    const e = err as { error?: unknown; message?: string };
    if (typeof e?.error === 'string' && e.error.trim()) {
      return e.error;
    }
    const obj = e?.error as { message?: string; error?: string } | undefined;
    return obj?.message || obj?.error || null;
  }
}
