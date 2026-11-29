export type Role = 'ETUDIANT' | 'ORGANISATEUR' | 'ADMIN';

export type DemandeOrganisateur = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LoginRequest {
  email: string;
  motDePasse: string;
}

export interface RegisterRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  ville: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  expireDansMinutes: number;
  userId: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
  demandeOrganisateur?: DemandeOrganisateur;
  messageDemandeOrganisateur?: string | null;
  ville?: string | null;
}

export interface UserProfile {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  ville: string | null;
  role: Role;
  statut: string;
  demandeOrganisateur: DemandeOrganisateur;
  messageDemandeOrganisateur?: string | null;
  createdAt: string;
}

export interface UpdateProfileRequest {
  prenom: string;
  nom: string;
  email: string;
  ville?: string | null;
  motDePasse?: string;
}

export interface AdminUserUpdateRequest {
  role: Role;
}