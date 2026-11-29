export interface ForumCategory {
  id: number;
  libelle: string;
}

export interface ForumPost {
  id: number;
  titre: string;
  description: string;
  categorieId: number;
  categorieLibelle: string;
  statut: string;
  auteurId: number;
  auteurNom: string;
  createdAt: string;
  nombreLikes: number;
  likeParMoi: boolean;
}

export interface CreateForumPostRequest {
  titre: string;
  description: string;
  categorieId: number;
}

export interface ForumFilterParams {
  categorieId?: number | null;
  motCle?: string;
}

export interface LikeResponse {
  postId: number;
  aime: boolean;
  nombreLikes: number;
}

export interface CommentItem {
  id: number;
  postId: number;
  auteurId: number;
  auteurNom: string;
  auteurPrenom: string;
  texte: string;
  createdAt: string;
}

export interface CreateCommentRequest {
  texte: string;
}
