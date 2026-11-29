package com.example.backend.service;

import com.example.backend.dto.AdminUserUpdateDto;
import com.example.backend.dto.MeUpdateDto;
import com.example.backend.dto.UserRegistrationDto;
import com.example.backend.dto.UserResponseDto;
import com.example.backend.dto.UserUpdateDto;
import com.example.backend.entity.DemandeOrganisateur;
import com.example.backend.entity.Role;
import com.example.backend.entity.StatutUser;
import com.example.backend.entity.User;
import com.example.backend.messaging.EventProducer;
import com.example.backend.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EventProducer eventProducer;
    private final NotificationService notificationService;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       EventProducer eventProducer,
                       NotificationService notificationService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.eventProducer = eventProducer;
        this.notificationService = notificationService;
    }

    public UserResponseDto createUser(UserRegistrationDto registration) {
        if (registration.getRole() != null && registration.getRole() != Role.ETUDIANT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le rôle doit être ETUDIANT.");
        }

        String password = registration.getMotDePasse();
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le mot de passe dépasse 72 octets.");
        }

        String email = registration.getEmail();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet email est déjà utilisé.");
        }

        User user = new User();
        user.setPrenom(registration.getPrenom());
        user.setNom(registration.getNom());
        user.setEmail(email);
        user.setMotDePasse(passwordEncoder.encode(password));
        user.setDateNaissance(registration.getDateNaissance());
        user.setVille(registration.getVille());

        try {
            User savedUser = userRepository.save(user);

            eventProducer.sendUserCreatedEvent(savedUser);

            return toResponseDto(savedUser);
        } catch (DataIntegrityViolationException exception) {
            // Deux inscriptions peuvent passer le premier contrôle en même temps.
            if (userRepository.existsByEmail(email)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet email est déjà utilisé.", exception);
            }
            throw exception;
        }
    }

    public List<UserResponseDto> getAllUsers() {
        return userRepository.findByStatut(StatutUser.ACTIF).stream()
                .map(this::toResponseDto)
                .toList();
    }

    public Optional<UserResponseDto> getUserById(Integer id) {
        return userRepository.findById(id)
                .filter(user -> user.getStatut() != StatutUser.SUPPRIME)
                .map(this::toResponseDto);
    }

    @Transactional
    public UserResponseDto updateUser(Integer id, UserUpdateDto update) {
        User user = findUserForWrite(id);
        user.setPrenom(update.prenom());
        user.setNom(update.nom());
        user.setVille(update.ville());
        user.setDateNaissance(update.dateNaissance());
        user.setNotificationsActives(update.notificationsActives());
        return toResponseDto(user);
    }

    @Transactional(readOnly = true)
    public UserResponseDto getMe(Integer userId) {
        User user = findActiveUser(userId);
        return toResponseDto(user);
    }

    @Transactional
    public UserResponseDto updateMe(Integer userId, MeUpdateDto update) {
        User user = findUserForWrite(userId);
        if (user.getStatut() != StatutUser.ACTIF) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Compte inactif.");
        }

        String normalizedEmail = update.email().trim();
        if (!normalizedEmail.equalsIgnoreCase(user.getEmail())
                && userRepository.existsByEmailAndIdNot(normalizedEmail, user.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet email est déjà utilisé.");
        }

        if (update.motDePasse() != null && !update.motDePasse().isBlank()) {
            String password = update.motDePasse();
            if (password.length() < 6) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Le mot de passe doit contenir au moins 6 caractères.");
            }
            if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Le mot de passe dépasse 72 octets.");
            }
            user.setMotDePasse(passwordEncoder.encode(password));
        }

        user.setPrenom(update.prenom().trim());
        user.setNom(update.nom().trim());
        user.setEmail(normalizedEmail);
        if (update.ville() != null) {
            String trimmedVille = update.ville().trim();
            user.setVille(trimmedVille.isEmpty() ? null : trimmedVille);
        }

        return toResponseDto(user);
    }

    @Transactional
    public UserResponseDto requestOrganizer(Integer userId, String message) {
        User user = findUserForWrite(userId);
        if (user.getStatut() != StatutUser.ACTIF) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Compte inactif.");
        }
        if (user.getRole() != Role.ETUDIANT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Seuls les étudiants peuvent demander le statut organisateur.");
        }
        if (user.getDemandeOrganisateur() == DemandeOrganisateur.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Une demande est déjà en cours de validation.");
        }

        user.setDemandeOrganisateur(DemandeOrganisateur.PENDING);
        String trimmedMessage = (message == null || message.isBlank()) ? null : message.trim();
        user.setMessageDemandeOrganisateur(trimmedMessage);

        List<User> admins = userRepository.findByRoleAndStatut(Role.ADMIN, StatutUser.ACTIF);
        notificationService.notifierNouvelleDemandeOrganisateur(user, trimmedMessage, admins);

        return toResponseDto(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponseDto> getPendingOrganizerRequests(Integer adminUserId) {
        verifierAdmin(adminUserId);
        return userRepository
                .findByDemandeOrganisateurAndStatutOrderByCreatedAtAsc(
                        DemandeOrganisateur.PENDING, StatutUser.ACTIF)
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional
    public UserResponseDto approveOrganizerRequest(Integer adminUserId, Integer targetUserId) {
        verifierAdmin(adminUserId);
        User target = findUserForWrite(targetUserId);
        if (target.getStatut() != StatutUser.ACTIF) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce compte n'est pas actif.");
        }
        if (target.getDemandeOrganisateur() != DemandeOrganisateur.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Aucune demande en attente pour cet utilisateur.");
        }

        Role ancienRole = target.getRole();
        target.setRole(Role.ORGANISATEUR);
        target.setDemandeOrganisateur(DemandeOrganisateur.APPROVED);
        notificationService.notifierChangementRole(target, ancienRole, Role.ORGANISATEUR);
        return toResponseDto(target);
    }

    @Transactional
    public UserResponseDto rejectOrganizerRequest(Integer adminUserId, Integer targetUserId) {
        verifierAdmin(adminUserId);
        User target = findUserForWrite(targetUserId);
        if (target.getStatut() != StatutUser.ACTIF) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce compte n'est pas actif.");
        }
        if (target.getDemandeOrganisateur() != DemandeOrganisateur.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Aucune demande en attente pour cet utilisateur.");
        }

        target.setDemandeOrganisateur(DemandeOrganisateur.REJECTED);
        notificationService.notifierRefusOrganisateur(target);
        return toResponseDto(target);
    }

    @Transactional(readOnly = true)
    public List<UserResponseDto> getAllUsersForAdmin(Integer adminUserId) {
        verifierAdmin(adminUserId);
        return userRepository.findByStatutNotOrderByNomAscPrenomAsc(StatutUser.SUPPRIME)
                .stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Transactional
    public UserResponseDto updateUserByAdmin(Integer adminUserId, Integer targetUserId, AdminUserUpdateDto dto) {
        verifierAdmin(adminUserId);
        if (adminUserId.equals(targetUserId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Un administrateur ne peut pas modifier son propre rôle.");
        }

        User target = findUserForWrite(targetUserId);
        if (target.getStatut() != StatutUser.ACTIF) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce compte n'est pas actif.");
        }

        Role ancienRole = target.getRole();
        Role nouveauRole = dto.role();
        target.setRole(nouveauRole);

        if (nouveauRole == Role.ORGANISATEUR && target.getDemandeOrganisateur() == DemandeOrganisateur.PENDING) {
            target.setDemandeOrganisateur(DemandeOrganisateur.APPROVED);
        }

        if (ancienRole != nouveauRole) {
            notificationService.notifierChangementRole(target, ancienRole, nouveauRole);
        }

        return toResponseDto(target);
    }

    @Transactional
    public void deleteUser(Integer id) {
        User user = findUserForWrite(id);
        user.setStatut(StatutUser.SUPPRIME);
        user.setDeletedAt(LocalDateTime.now());
    }

    private User findActiveUser(Integer id) {
        return userRepository.findById(id)
                .filter(user -> user.getStatut() == StatutUser.ACTIF)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Utilisateur inconnu ou inactif."));
    }

    private void verifierAdmin(Integer adminUserId) {
        User admin = findActiveUser(adminUserId);
        if (admin.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Accès réservé aux administrateurs.");
        }
    }

    private User findUserForWrite(Integer id) {
        return userRepository.findByIdAndStatutNot(id, StatutUser.SUPPRIME)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable."));
    }

    private UserResponseDto toResponseDto(User user) {
        return new UserResponseDto(
                user.getId(),
                user.getPrenom(),
                user.getNom(),
                user.getEmail(),
                user.getVille(),
                user.getRole(),
                user.getStatut(),
                user.getDemandeOrganisateur(),
                user.getMessageDemandeOrganisateur(),
                user.getCreatedAt()
        );
    }
}
