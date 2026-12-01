import { Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { FavoriService } from '../../core/services/favori.service';
import { DEFAULT_FORUM_CATEGORIES, ForumService } from '../../core/services/forum.service';
import { NotificationService } from '../../core/services/notification.service';
import { UserProfileModalService } from '../../core/services/user-profile-modal.service';
import { CommentItem, ForumCategory, ForumPost } from '../../models/forum.model';

@Component({
  selector: 'app-forum',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './forum.component.html',
  styleUrl: './forum.component.scss'
})
export class ForumComponent implements OnInit {
  private readonly forumService = inject(ForumService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly profileModalService = inject(UserProfileModalService);
  readonly favoriService = inject(FavoriService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly posts = signal<ForumPost[]>([]);
  readonly categories = signal<ForumCategory[]>([...DEFAULT_FORUM_CATEGORIES]);

  readonly selectedCategoryId = signal<number | null>(null);
  readonly onlyMyPosts = signal(false);
  readonly quickSearch = signal('');

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly pageSuccessMessage = signal<string | null>(null);

  // Vue détail d'un post (inspirée de la maquette)
  readonly selectedPostId = signal<number | null>(null);
  readonly selectedPost = computed(() => {
    const id = this.selectedPostId();
    if (id === null) return null;
    return this.posts().find((p) => p.id === id) ?? null;
  });

  readonly pendingLikeIds = signal<Set<number>>(new Set());
  readonly loadingCommentsIds = signal<Set<number>>(new Set());
  readonly commentsByPost = signal<Record<number, CommentItem[]>>({});
  readonly commentDrafts = signal<Record<number, string>>({});
  readonly submittingCommentIds = signal<Set<number>>(new Set());
  readonly commentErrors = signal<Record<number, string>>({});
  readonly confirmDeleteCommentId = signal<number | null>(null);
  readonly deletingCommentIds = signal<Set<number>>(new Set());

  // Modale de publication d'un sujet
  readonly showCreateModal = signal(false);
  readonly creatingPost = signal(false);
  readonly modalError = signal<string | null>(null);
  formTitre = '';
  formCategorieId: number | null = DEFAULT_FORUM_CATEGORIES[0].id;
  formDescription = '';

  // Modale de suppression d'un sujet
  readonly deletingPost = signal<ForumPost | null>(null);
  readonly deletingPostInProgress = signal(false);
  readonly deletePostError = signal<string | null>(null);

  readonly filteredPosts = computed(() => {
    const catId = this.selectedCategoryId();
    const myOnly = this.onlyMyPosts();
    const query = this.quickSearch().trim().toLowerCase();
    const currentUserId = this.authService.currentUser()?.userId;

    return this.posts().filter((post) => {
      if (catId !== null && post.categorieId !== catId) {
        return false;
      }
      if (myOnly && post.auteurId !== currentUserId) {
        return false;
      }
      if (query) {
        const matchTitre = post.titre.toLowerCase().includes(query);
        const matchDesc = post.description.toLowerCase().includes(query);
        const matchAuteur = post.auteurNom.toLowerCase().includes(query);
        const matchCat = post.categorieLibelle.toLowerCase().includes(query);
        if (!matchTitre && !matchDesc && !matchAuteur && !matchCat) {
          return false;
        }
      }
      return true;
    });
  });

  readonly hasActiveFilters = computed(
    () =>
      this.quickSearch().trim().length > 0 ||
      this.selectedCategoryId() !== null ||
      this.onlyMyPosts()
  );

  ngOnInit(): void {
    this.authService.refreshCurrentUser().subscribe({ error: () => {} });
    this.loadPosts();

    this.route.queryParams.subscribe((params) => {
      const rawId = params['postId'];
      const postId = rawId ? Number(rawId) : null;
      if (postId && !Number.isNaN(postId)) {
        this.openPostDetail(postId, false);
      } else {
        this.selectedPostId.set(null);
      }
    });
  }

  loadPosts(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.forumService.getPosts().subscribe({
      next: (list) => {
        this.posts.set(list);
        this.mergeCategoriesFromPosts(list);
        this.loading.set(false);
        this.preloadCommentCounts(list);

        const targetId = this.selectedPostId();
        if (targetId !== null && !list.some((p) => p.id === targetId)) {
          this.fetchSinglePost(targetId);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          err.error?.message || 'Impossible de charger les sujets du forum.'
        );
      }
    });
  }

  openPostDetail(postId: number, updateUrl = true): void {
    this.selectedPostId.set(postId);
    this.confirmDeleteCommentId.set(null);

    if (!this.commentsByPost()[postId]) {
      this.loadComments(postId);
    }

    if (!this.loading() && !this.posts().some((p) => p.id === postId)) {
      this.fetchSinglePost(postId);
    }

    if (updateUrl) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { postId },
        queryParamsHandling: 'merge'
      });
    }
  }

  backToList(): void {
    this.selectedPostId.set(null);
    this.confirmDeleteCommentId.set(null);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { postId: null },
      queryParamsHandling: 'merge'
    });
  }

  isMyPost(post: ForumPost): boolean {
    const userId = this.authService.currentUser()?.userId;
    return userId !== undefined && post.auteurId === userId;
  }

  canDeleteComment(comment: CommentItem): boolean {
    const user = this.authService.currentUser();
    if (!user) return false;
    return user.role === 'ADMIN' || comment.auteurId === user.userId;
  }

  canDeletePost(post: ForumPost): boolean {
    const user = this.authService.currentUser();
    if (!user) return false;
    return user.role === 'ADMIN' || post.auteurId === user.userId;
  }

  openProfile(userId: number, event?: Event): void {
    event?.stopPropagation();
    this.profileModalService.open(userId);
  }

  openDeletePostModal(post: ForumPost, event?: Event): void {
    event?.stopPropagation();
    this.deletePostError.set(null);
    this.deletingPost.set(post);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  closeDeletePostModal(): void {
    if (this.deletingPostInProgress()) return;
    this.deletingPost.set(null);
  }

  onConfirmDeletePost(): void {
    const target = this.deletingPost();
    if (!target || this.deletingPostInProgress()) return;

    this.deletingPostInProgress.set(true);
    this.deletePostError.set(null);

    this.forumService.deletePost(target.id).subscribe({
      next: () => {
        this.deletingPostInProgress.set(false);
        this.deletingPost.set(null);
        this.posts.update((list) => list.filter((p) => p.id !== target.id));
        if (this.selectedPostId() === target.id) {
          this.backToList();
        }
        this.pageSuccessMessage.set(`Le sujet « ${target.titre} » a été supprimé.`);
      },
      error: (err) => {
        this.deletingPostInProgress.set(false);
        this.deletePostError.set(
          err?.error?.message || 'Impossible de supprimer ce sujet.'
        );
      }
    });
  }

  getInitials(fullName: string): string {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getCommentCount(postId: number): number | null {
    const comments = this.commentsByPost()[postId];
    return comments ? comments.length : null;
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId.set(categoryId);
  }

  toggleMyPosts(): void {
    this.onlyMyPosts.update((v) => !v);
  }

  resetFilters(): void {
    this.quickSearch.set('');
    this.selectedCategoryId.set(null);
    this.onlyMyPosts.set(false);
  }

  openCreateModal(): void {
    this.modalError.set(null);
    this.pageSuccessMessage.set(null);
    this.formTitre = '';
    this.formCategorieId = this.categories()[0]?.id ?? DEFAULT_FORUM_CATEGORIES[0].id;
    this.formDescription = '';
    this.showCreateModal.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    requestAnimationFrame(() => {
      const backdrop = this.elementRef.nativeElement.querySelector('.modal-backdrop') as HTMLElement | null;
      if (backdrop) {
        backdrop.scrollTop = 0;
      }
    });
  }

  closeCreateModal(): void {
    if (this.creatingPost()) return;
    this.showCreateModal.set(false);
  }

  onSubmitCreatePost(): void {
    this.modalError.set(null);
    const titre = this.formTitre.trim();
    const description = this.formDescription.trim();

    if (!titre || !description || !this.formCategorieId) {
      this.modalError.set('Veuillez renseigner le titre, la thématique et le contenu du sujet.');
      return;
    }

    if (titre.length > 200) {
      this.modalError.set('Le titre ne peut pas dépasser 200 caractères.');
      return;
    }

    this.creatingPost.set(true);
    this.forumService
      .createPost({
        titre,
        description,
        categorieId: this.formCategorieId
      })
      .subscribe({
        next: (created) => {
          this.creatingPost.set(false);
          this.showCreateModal.set(false);
          this.posts.update((list) => [created, ...list]);
          this.commentsByPost.update((map) => ({ ...map, [created.id]: [] }));
          this.pageSuccessMessage.set(`Sujet « ${created.titre} » publié sur le forum.`);
          this.notificationService.loadNotifications(true);
        },
        error: (err) => {
          this.creatingPost.set(false);
          this.modalError.set(
            err.error?.message || 'Impossible de publier ce sujet pour le moment.'
          );
        }
      });
  }

  onToggleLike(post: ForumPost): void {
    if (this.pendingLikeIds().has(post.id)) return;

    this.pendingLikeIds.update((set) => {
      const next = new Set(set);
      next.add(post.id);
      return next;
    });

    this.forumService.toggleLike(post.id).subscribe({
      next: (res) => {
        this.posts.update((list) =>
          list.map((p) =>
            p.id === res.postId
              ? { ...p, likeParMoi: res.aime, nombreLikes: res.nombreLikes }
              : p
          )
        );
        this.clearPendingLike(post.id);
      },
      error: () => {
        this.clearPendingLike(post.id);
      }
    });
  }

  loadComments(postId: number): void {
    this.loadingCommentsIds.update((set) => {
      const next = new Set(set);
      next.add(postId);
      return next;
    });

    this.forumService.getComments(postId).subscribe({
      next: (comments) => {
        this.commentsByPost.update((map) => ({ ...map, [postId]: comments }));
        this.clearLoadingComments(postId);
      },
      error: (err) => {
        this.clearLoadingComments(postId);
        this.commentErrors.update((map) => ({
          ...map,
          [postId]: err.error?.message || 'Impossible de charger les commentaires.'
        }));
      }
    });
  }

  getCommentDraft(postId: number): string {
    return this.commentDrafts()[postId] ?? '';
  }

  setCommentDraft(postId: number, value: string): void {
    this.commentDrafts.update((map) => ({ ...map, [postId]: value }));
    if (this.commentErrors()[postId]) {
      this.commentErrors.update((map) => {
        const next = { ...map };
        delete next[postId];
        return next;
      });
    }
  }

  onSubmitComment(postId: number): void {
    const texte = this.getCommentDraft(postId).trim();
    if (!texte) {
      this.commentErrors.update((map) => ({
        ...map,
        [postId]: 'Le commentaire ne peut pas être vide.'
      }));
      return;
    }

    if (texte.length > 2000) {
      this.commentErrors.update((map) => ({
        ...map,
        [postId]: 'Le commentaire est trop long (2000 caractères max).'
      }));
      return;
    }

    if (this.submittingCommentIds().has(postId)) return;

    this.submittingCommentIds.update((set) => {
      const next = new Set(set);
      next.add(postId);
      return next;
    });

    this.forumService.addComment(postId, { texte }).subscribe({
      next: (created) => {
        this.commentsByPost.update((map) => ({
          ...map,
          [postId]: [...(map[postId] ?? []), created]
        }));
        this.commentDrafts.update((map) => ({ ...map, [postId]: '' }));
        this.clearSubmittingComment(postId);
        this.notificationService.loadNotifications(true);
      },
      error: (err) => {
        this.clearSubmittingComment(postId);
        this.commentErrors.update((map) => ({
          ...map,
          [postId]: err.error?.message || 'Impossible de publier le commentaire.'
        }));
      }
    });
  }

  askDeleteComment(commentId: number): void {
    this.confirmDeleteCommentId.set(commentId);
  }

  cancelDeleteComment(): void {
    this.confirmDeleteCommentId.set(null);
  }

  confirmDeleteComment(postId: number, comment: CommentItem): void {
    if (!this.canDeleteComment(comment)) return;
    if (this.deletingCommentIds().has(comment.id)) return;

    this.deletingCommentIds.update((set) => {
      const next = new Set(set);
      next.add(comment.id);
      return next;
    });

    this.forumService.deleteComment(comment.id).subscribe({
      next: () => {
        this.commentsByPost.update((map) => ({
          ...map,
          [postId]: (map[postId] ?? []).filter((c) => c.id !== comment.id)
        }));
        this.confirmDeleteCommentId.set(null);
        this.clearDeletingComment(comment.id);
      },
      error: (err) => {
        this.clearDeletingComment(comment.id);
        this.confirmDeleteCommentId.set(null);
        this.commentErrors.update((map) => ({
          ...map,
          [postId]: err.error?.message || 'Suppression refusée ou impossible.'
        }));
      }
    });
  }

  formatRelativeDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;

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
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  private preloadCommentCounts(list: ForumPost[]): void {
    for (const post of list) {
      if (this.commentsByPost()[post.id] !== undefined) continue;
      this.forumService.getComments(post.id).subscribe({
        next: (comments) => {
          this.commentsByPost.update((map) => ({ ...map, [post.id]: comments }));
        },
        error: () => {}
      });
    }
  }

  private fetchSinglePost(postId: number): void {
    this.forumService.getPostById(postId).subscribe({
      next: (post) => {
        this.posts.update((list) =>
          list.some((p) => p.id === post.id) ? list : [post, ...list]
        );
      },
      error: () => {
        this.selectedPostId.set(null);
      }
    });
  }

  private mergeCategoriesFromPosts(list: ForumPost[]): void {
    const map = new Map<number, ForumCategory>();
    for (const cat of DEFAULT_FORUM_CATEGORIES) {
      map.set(cat.id, cat);
    }
    for (const post of list) {
      if (!map.has(post.categorieId)) {
        map.set(post.categorieId, {
          id: post.categorieId,
          libelle: post.categorieLibelle
        });
      }
    }
    this.categories.set(Array.from(map.values()));
  }

  private clearPendingLike(postId: number): void {
    this.pendingLikeIds.update((set) => {
      const next = new Set(set);
      next.delete(postId);
      return next;
    });
  }

  private clearLoadingComments(postId: number): void {
    this.loadingCommentsIds.update((set) => {
      const next = new Set(set);
      next.delete(postId);
      return next;
    });
  }

  private clearSubmittingComment(postId: number): void {
    this.submittingCommentIds.update((set) => {
      const next = new Set(set);
      next.delete(postId);
      return next;
    });
  }

  private clearDeletingComment(commentId: number): void {
    this.deletingCommentIds.update((set) => {
      const next = new Set(set);
      next.delete(commentId);
      return next;
    });
  }
}
