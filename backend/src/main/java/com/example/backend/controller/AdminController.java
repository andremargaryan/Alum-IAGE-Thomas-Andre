package com.example.backend.controller;

import com.example.backend.dto.AdminUserUpdateDto;
import com.example.backend.dto.UserResponseDto;
import com.example.backend.security.JwtInterceptor;
import com.example.backend.security.UtilisateurConnecte;
import com.example.backend.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserService userService;

    @GetMapping("/organizer-requests")
    public List<UserResponseDto> getPendingOrganizerRequests(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi) {
        return userService.getPendingOrganizerRequests(moi.userId());
    }

    @PutMapping("/organizer-requests/{id}/approve")
    public UserResponseDto approveOrganizerRequest(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
            @PathVariable("id") Integer id) {
        return userService.approveOrganizerRequest(moi.userId(), id);
    }

    @PutMapping("/organizer-requests/{id}/reject")
    public UserResponseDto rejectOrganizerRequest(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
            @PathVariable("id") Integer id) {
        return userService.rejectOrganizerRequest(moi.userId(), id);
    }

    @GetMapping("/users")
    public List<UserResponseDto> getAllUsers(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi) {
        return userService.getAllUsersForAdmin(moi.userId());
    }

    @PutMapping("/users/{id}")
    public UserResponseDto updateUserByAdmin(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
            @PathVariable("id") Integer id,
            @Valid @RequestBody AdminUserUpdateDto dto) {
        return userService.updateUserByAdmin(moi.userId(), id, dto);
    }
}
