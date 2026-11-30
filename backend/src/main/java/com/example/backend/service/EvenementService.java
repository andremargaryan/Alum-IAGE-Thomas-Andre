package com.example.backend.service;

import com.example.backend.dto.request.PostEvenementCreateDto;
import com.example.backend.dto.request.PostEvenementUpdateDto;
import com.example.backend.dto.response.CategorieResponseDto;
import com.example.backend.dto.response.PostEvenementResponseDto;
import com.example.backend.entity.Categorie;
import com.example.backend.entity.EvenementInscription;
import com.example.backend.entity.PostEvenement;
import com.example.backend.entity.Role;
import com.example.backend.entity.StatutInscription;
import com.example.backend.entity.StatutPost;
import com.example.backend.entity.StatutUser;
import com.example.backend.entity.TypePost;
import com.example.backend.entity.User;
import com.example.backend.repository.CategorieRepository;
import com.example.backend.repository.EvenementInscriptionRepository;
import com.example.backend.repository.PostEvenementRepository;
import com.example.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

// Logique métier des événements : création (réservée aux organisateurs et admins),
// recherche avec filtres, et calcul de la jauge de places.
@Service
@RequiredArgsConstructor
public class EvenementService {

    private final PostEvenementRepository postEvenementRepository;
    private final EvenementInscriptionRepository evenementInscriptionRepository;
    private final CategorieRepository categorieRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    // ------------------------------------------------------------ Création

    @Transactional
    public PostEvenementResponseDto creerEvenement(Integer auteurId, PostEvenementCreateDto dto) {
        User auteur = trouverAuteurAutorise(auteurId);

        Categorie categorie = trouverCategorieEvenement(dto.getCategorieId());

        PostEvenement evenement = new PostEvenement();
        evenement.setUser(auteur);
        evenement.setCategorie(categorie);
        evenement.setTitre(dto.getTitre().trim());
        evenement.setDescription(dto.getDescription().trim());
        evenement.setDateEvenement(dto.getDateEvenement());
        evenement.setLieu(dto.getLieu().trim());
        evenement.setAdresse(dto.getAdresse().trim());
        evenement.setCapaciteMax(dto.getCapaciteMax());
        // statut = PUBLIE par défaut (voir Post), type_post = EVENEMENT écrit par Hibernate

        PostEvenement enregistre = postEvenementRepository.save(evenement);
        return PostEvenementResponseDto.from(enregistre, 0, 0);   // personne n'est encore inscrit
    }

    @Transactional
    public PostEvenementResponseDto modifierEvenement(Integer evenementId, Integer acteurId, PostEvenementUpdateDto dto) {
        PostEvenement evenement = postEvenementRepository.findByIdForUpdate(evenementId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + evenementId));
        User acteur = trouverActeurActif(acteurId);
        verifierDroitModification(evenement, acteur);

        Categorie categorie = trouverCategorieEvenement(dto.getCategorieId());

        evenement.setCategorie(categorie);
        evenement.setTitre(dto.getTitre().trim());
        evenement.setDescription(dto.getDescription().trim());
        evenement.setDateEvenement(dto.getDateEvenement());
        evenement.setLieu(dto.getLieu().trim());
        evenement.setAdresse(dto.getAdresse().trim());
        evenement.setCapaciteMax(dto.getCapaciteMax());

        // Si la capacité augmente (ou devient illimitée) et que l'événement est ouvert, on promeut la liste d'attente
        if (evenement.getStatut() == StatutPost.PUBLIE && evenement.getDateEvenement().isAfter(LocalDateTime.now())) {
            long inscritsActuels = compterInscrits(evenementId);
            List<EvenementInscription> fileAttente = evenementInscriptionRepository
                    .findByEvenementIdAndStatutOrderByDateInscriptionAscIdUserIdAsc(evenementId, StatutInscription.EN_ATTENTE);
            for (EvenementInscription attente : fileAttente) {
                if (evenement.getCapaciteMax() != null && inscritsActuels >= evenement.getCapaciteMax()) {
                    break;
                }
                if (attente.getUser().getStatut() != StatutUser.ACTIF) {
                    continue;
                }
                attente.setStatut(StatutInscription.INSCRIT);
                inscritsActuels++;
                notificationService.notifierPlaceLiberee(evenement, attente.getUser());
            }
        }

        return PostEvenementResponseDto.from(evenement, compterInscrits(evenementId), compterEnAttente(evenementId));
    }

    @Transactional
    public void supprimerEvenement(Integer evenementId, Integer acteurId) {
        PostEvenement evenement = postEvenementRepository.findByIdForUpdate(evenementId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + evenementId));
        User acteur = trouverActeurActif(acteurId);
        verifierDroitModification(evenement, acteur);

        List<User> destinataires = evenementInscriptionRepository
                .findUsersByEvenementIdAndStatutIn(evenementId, List.of(StatutInscription.INSCRIT, StatutInscription.EN_ATTENTE));

        notificationService.notifierSuppressionEvenement(evenement.getTitre(), destinataires);
        postEvenementRepository.delete(evenement);
    }

    // ------------------------------------------------------------ Consultation

    // aVenir = true : seulement les événements à partir de maintenant (par défaut)
    @Transactional(readOnly = true)
    public List<PostEvenementResponseDto> rechercher(String motCle, String lieu, Integer categorieId, boolean aVenir) {
        LocalDateTime depuis = aVenir ? LocalDateTime.now() : null;
        return postEvenementRepository.rechercher(StatutPost.PUBLIE, videEnNull(motCle), videEnNull(lieu), categorieId, depuis)
                .stream()
                .map(evenement -> PostEvenementResponseDto.from(
                        evenement,
                        compterInscrits(evenement.getId()),
                        compterEnAttente(evenement.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategorieResponseDto> listerCategories() {
        return categorieRepository.findByTypePostOrderByLibelleAsc(TypePost.EVENEMENT).stream()
                .map(CategorieResponseDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PostEvenementResponseDto getEvenement(Integer id) {
        PostEvenement evenement = postEvenementRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Événement introuvable : " + id));
        return PostEvenementResponseDto.from(evenement, compterInscrits(id), compterEnAttente(id));
    }

    // ------------------------------------------------------------ Outils

    // Le nombre d'inscrits n'est jamais stocké : on le compte à chaque lecture, il ne peut donc pas être faux
    private long compterInscrits(Integer evenementId) {
        return evenementInscriptionRepository.countByEvenementIdAndStatut(evenementId, StatutInscription.INSCRIT);
    }

    private long compterEnAttente(Integer evenementId) {
        return evenementInscriptionRepository.countByEvenementIdAndStatut(evenementId, StatutInscription.EN_ATTENTE);
    }

    private Categorie trouverCategorieEvenement(Integer categorieId) {
        Categorie categorie = categorieRepository.findById(categorieId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Catégorie inconnue : " + categorieId));
        if (categorie.getTypePost() != TypePost.EVENEMENT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La catégorie " + categorie.getLibelle() + " n'est pas une catégorie d'événement");
        }
        return categorie;
    }

    private User trouverActeurActif(Integer userId) {
        return userRepository.findById(userId)
                .filter(user -> user.getStatut() == StatutUser.ACTIF)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Utilisateur inconnu ou inactif : " + userId));
    }

    private void verifierDroitModification(PostEvenement evenement, User acteur) {
        boolean estAdmin = acteur.getRole() == Role.ADMIN;
        boolean estOrganisateurCreateur = acteur.getRole() == Role.ORGANISATEUR
                && evenement.getUser().getId().equals(acteur.getId());
        if (!estAdmin && !estOrganisateurCreateur) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Seul un administrateur ou l'organisateur créateur peut modifier ou supprimer cet événement");
        }
    }

    // Seuls les comptes actifs ORGANISATEUR ou ADMIN peuvent créer un événement.
    // On relit le rôle en base (et pas dans le jeton) : un compte suspendu ou rétrogradé
    // depuis sa connexion perd ses droits tout de suite, sans attendre l'expiration du jeton.
    private User trouverAuteurAutorise(Integer auteurId) {
        User auteur = trouverActeurActif(auteurId);
        if (auteur.getRole() != Role.ORGANISATEUR && auteur.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Seuls les organisateurs et les administrateurs peuvent créer un événement");
        }
        return auteur;
    }

    // "?motCle=" (vide) doit se comporter comme "pas de filtre"
    private String videEnNull(String texte) {
        return (texte == null || texte.isBlank()) ? null : texte.trim();
    }
}
