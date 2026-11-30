import { Role } from './auth.model';

export interface UserFormationItem {
  id?: number;
  intitule: string;
  etablissement: string;
  anneeDebut: number;
  anneeFin: number | null;
}

export interface UserExperienceItem {
  id?: number;
  poste: string;
  entreprise: string;
  anneeDebut: number;
  anneeFin: number | null;
  retourExperience: string | null;
}

export interface DirectoryMember {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  ville: string | null;
  role: Role;
  formations: UserFormationItem[];
  experiences: UserExperienceItem[];
}

export interface DirectorySuggestions {
  formations: string[];
  etablissements: string[];
  postes: string[];
  entreprises: string[];
}

export interface ParcoursUpdateRequest {
  formations: Array<{
    intitule: string;
    etablissement: string;
    anneeDebut: number;
    anneeFin: number | null;
  }>;
  experiences: Array<{
    poste: string;
    entreprise: string;
    anneeDebut: number;
    anneeFin: number | null;
    retourExperience: string | null;
  }>;
}
