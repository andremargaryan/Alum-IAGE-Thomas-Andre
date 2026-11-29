package com.example.backend.controller;

import com.example.backend.dto.NotificationsFeedDto;
import com.example.backend.security.JwtInterceptor;
import com.example.backend.security.UtilisateurConnecte;
import com.example.backend.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationApiController {

    private final NotificationService notificationService;

    @GetMapping
    public NotificationsFeedDto getMyNotifications(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi) {
        return notificationService.getMyNotificationsFeed(moi);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
            @PathVariable("id") Integer id) {
        notificationService.markAsRead(moi, moi.userId(), id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi) {
        notificationService.markAllAsRead(moi, moi.userId());
        return ResponseEntity.noContent().build();
    }
}
