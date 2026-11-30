package com.example.backend.service;

import com.example.backend.dto.request.ParcoursUpdateDto;
import com.example.backend.dto.response.DirectoryMemberDto;
import com.example.backend.dto.response.DirectorySuggestionsDto;
import com.example.backend.dto.response.UserExperienceDto;
import com.example.backend.dto.response.UserFormationDto;
import com.example.backend.entity.Etablissement;
import com.example.backend.entity.StatutUser;
import com.example.backend.entity.User;
import com.example.backend.entity.UserExperience;
import com.example.backend.entity.UserFormation;
import com.example.backend.repository.EtablissementRepository;
import com.example.backend.repository.UserExperienceRepository;
import com.example.backend.repository.UserFormationRepository;
import com.example.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

@Service
@RequiredArgsConstructor
public class DirectoryService {

    private final UserRepository userRepository;
    private final UserFormationRepository userFormationRepository;
    private final UserExperienceRepository userExperienceRepository;
    private final EtablissementRepository etablissementRepository;
    private final NotificationService notificationService;

    private static final Comparator<UserFormation> FORMATION_SORT = Comparator
            .comparing((UserFormation f) -> f.getAnneeFin() == null ? Integer.MAX_VALUE : f.getAnneeFin(),
                    Comparator.reverseOrder())
            .thenComparing(UserFormation::getAnneeDebut, Comparator.reverseOrder())
            .thenComparing(UserFormation::getId, Comparator.reverseOrder());

    private static final Comparator<UserExperience> EXPERIENCE_SORT = Comparator
            .comparing((UserExperience e) -> e.getAnneeFin() == null ? Integer.MAX_VALUE : e.getAnneeFin(),
                    Comparator.reverseOrder())
            .thenComparing(UserExperience::getAnneeDebut, Comparator.reverseOrder())
            .thenComparing(UserExperience::getId, Comparator.reverseOrder());

    @Transactional(readOnly = true)
    public List<DirectoryMemberDto> getDirectory() {
        List<User> users = userRepository.findByStatutOrderByNomAscPrenomAsc(StatutUser.ACTIF);
        if (users.isEmpty()) {
            return List.of();
        }

        List<Integer> userIds = users.stream().map(User::getId).toList();

        Map<Integer, List<UserFormation>> formationsByUser = new LinkedHashMap<>();
        for (UserFormation f : userFormationRepository.findByUserIdInOrderByAnneeDebutDescIdDesc(userIds)) {
            formationsByUser.computeIfAbsent(f.getUser().getId(), k -> new ArrayList<>()).add(f);
        }

        Map<Integer, List<UserExperience>> experiencesByUser = new LinkedHashMap<>();
        for (UserExperience e : userExperienceRepository.findByUserIdInOrderByAnneeDebutDescIdDesc(userIds)) {
            experiencesByUser.computeIfAbsent(e.getUser().getId(), k -> new ArrayList<>()).add(e);
        }

        return users.stream()
                .map(user -> {
                    List<UserFormationDto> fDtos = formationsByUser
                            .getOrDefault(user.getId(), List.of())
                            .stream()
                            .sorted(FORMATION_SORT)
                            .map(UserFormationDto::from)
                            .toList();
                    List<UserExperienceDto> eDtos = experiencesByUser
                            .getOrDefault(user.getId(), List.of())
                            .stream()
                            .sorted(EXPERIENCE_SORT)
                            .map(UserExperienceDto::from)
                            .toList();
                    return DirectoryMemberDto.from(user, fDtos, eDtos);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public DirectoryMemberDto getUserProfile(Integer userId) {
        User user = userRepository.findById(userId)
                .filter(u -> u.getStatut() != StatutUser.SUPPRIME)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Utilisateur introuvable : " + userId));

        return buildMemberDto(user);
    }

    @Transactional
    public DirectoryMemberDto updateMyParcours(Integer userId, ParcoursUpdateDto dto) {
        User user = userRepository.findById(userId)
                .filter(u -> u.getStatut() == StatutUser.ACTIF)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Utilisateur inconnu ou inactif."));

        for (ParcoursUpdateDto.FormationInput f : dto.formations()) {
            if (f.anneeFin() != null && f.anneeFin() < f.anneeDebut()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "L'année de fin d'une formation ne peut pas être antérieure à son année de début.");
            }
        }
        for (ParcoursUpdateDto.ExperienceInput e : dto.experiences()) {
            if (e.anneeFin() != null && e.anneeFin() < e.anneeDebut()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "L'année de fin d'une expérience ne peut pas être antérieure à son année de début.");
            }
        }

        userFormationRepository.deleteByUserId(userId);
        userExperienceRepository.deleteByUserId(userId);
        userFormationRepository.flush();
        userExperienceRepository.flush();

        List<UserFormation> newFormations = dto.formations().stream().map(input -> {
            UserFormation f = new UserFormation();
            f.setUser(user);
            f.setIntitule(input.intitule().trim());
            f.setEtablissement(input.etablissement().trim());
            f.setAnneeDebut(input.anneeDebut());
            f.setAnneeFin(input.anneeFin());
            return f;
        }).toList();

        List<UserExperience> newExperiences = dto.experiences().stream().map(input -> {
            UserExperience e = new UserExperience();
            e.setUser(user);
            e.setPoste(input.poste().trim());
            e.setEntreprise(input.entreprise().trim());
            e.setAnneeDebut(input.anneeDebut());
            e.setAnneeFin(input.anneeFin());
            String retour = input.retourExperience();
            e.setRetourExperience(retour == null || retour.isBlank() ? null : retour.trim());
            return e;
        }).toList();

        userFormationRepository.saveAll(newFormations);
        userExperienceRepository.saveAll(newExperiences);

        notificationService.notifierMiseAJourParcours(user);

        return buildMemberDto(user);
    }

    @Transactional(readOnly = true)
    public DirectorySuggestionsDto getSuggestions() {
        Set<String> formations = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        formations.addAll(cleanNonBlank(userFormationRepository.findDistinctIntitules()));

        Set<String> etablissements = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        etablissements.addAll(cleanNonBlank(userFormationRepository.findDistinctEtablissements()));
        etablissementRepository.findAll().stream()
                .map(Etablissement::getNom)
                .filter(n -> n != null && !n.isBlank())
                .map(String::trim)
                .forEach(etablissements::add);

        Set<String> postes = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        postes.addAll(cleanNonBlank(userExperienceRepository.findDistinctPostes()));

        Set<String> entreprises = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        entreprises.addAll(cleanNonBlank(userExperienceRepository.findDistinctEntreprises()));

        return new DirectorySuggestionsDto(
                List.copyOf(formations),
                List.copyOf(etablissements),
                List.copyOf(postes),
                List.copyOf(entreprises)
        );
    }

    private DirectoryMemberDto buildMemberDto(User user) {
        List<UserFormationDto> fDtos = userFormationRepository
                .findByUserIdOrderByAnneeDebutDescIdDesc(user.getId())
                .stream()
                .sorted(FORMATION_SORT)
                .map(UserFormationDto::from)
                .toList();

        List<UserExperienceDto> eDtos = userExperienceRepository
                .findByUserIdOrderByAnneeDebutDescIdDesc(user.getId())
                .stream()
                .sorted(EXPERIENCE_SORT)
                .map(UserExperienceDto::from)
                .toList();

        return DirectoryMemberDto.from(user, fDtos, eDtos);
    }

    private List<String> cleanNonBlank(List<String> raw) {
        return raw.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .toList();
    }
}
