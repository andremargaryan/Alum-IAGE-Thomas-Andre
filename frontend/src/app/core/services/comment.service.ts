import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CommentItem, CreateCommentRequest } from '../../models/forum.model';

// Commentaires génériques sur un post (sujet de forum OU événement).
// Le back expose les mêmes routes quel que soit le type de post.
@Injectable({
  providedIn: 'root'
})
export class CommentService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:8080/api/posts';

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
