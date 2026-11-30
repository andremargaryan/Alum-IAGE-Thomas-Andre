import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CommentItem,
  CreateCommentRequest,
  CreateForumPostRequest,
  ForumCategory,
  ForumFilterParams,
  ForumPost,
  LikeResponse
} from '../../models/forum.model';

export const DEFAULT_FORUM_CATEGORIES: ForumCategory[] = [
  { id: 5, libelle: 'Emploi' },
  { id: 6, libelle: 'Entraide' },
  { id: 7, libelle: 'Discussion' }
];

@Injectable({
  providedIn: 'root'
})
export class ForumService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:8080/api/posts';

  getPosts(filters: ForumFilterParams = {}): Observable<ForumPost[]> {
    let params = new HttpParams();

    if (filters.categorieId !== undefined && filters.categorieId !== null) {
      params = params.set('categorieId', String(filters.categorieId));
    }
    if (filters.motCle?.trim()) {
      params = params.set('motCle', filters.motCle.trim());
    }

    return this.http.get<ForumPost[]>(this.API_URL, { params });
  }

  getPostById(postId: number): Observable<ForumPost> {
    return this.http.get<ForumPost>(`${this.API_URL}/${postId}`);
  }

  createPost(payload: CreateForumPostRequest): Observable<ForumPost> {
    return this.http.post<ForumPost>(this.API_URL, payload);
  }

  deletePost(postId: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${postId}`);
  }

  toggleLike(postId: number): Observable<LikeResponse> {
    return this.http.post<LikeResponse>(`${this.API_URL}/${postId}/like`, {});
  }

  getComments(postId: number): Observable<CommentItem[]> {
    return this.http.get<CommentItem[]>(`${this.API_URL}/${postId}/comments`);
  }

  addComment(postId: number, payload: CreateCommentRequest): Observable<CommentItem> {
    return this.http.post<CommentItem>(`${this.API_URL}/${postId}/comments`, payload);
  }

  deleteComment(commentId: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/comments/${commentId}`);
  }
}
