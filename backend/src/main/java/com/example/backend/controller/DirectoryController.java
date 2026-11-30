package com.example.backend.controller;

import com.example.backend.dto.request.ParcoursUpdateDto;
import com.example.backend.dto.response.DirectoryMemberDto;
import com.example.backend.dto.response.DirectorySuggestionsDto;
import com.example.backend.security.JwtInterceptor;
import com.example.backend.security.UtilisateurConnecte;
import com.example.backend.service.DirectoryService;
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
@RequestMapping("/api")
@RequiredArgsConstructor
public class DirectoryController {

    private final DirectoryService directoryService;

    @GetMapping("/directory")
    public List<DirectoryMemberDto> getDirectory() {
        return directoryService.getDirectory();
    }

    @GetMapping("/directory/suggestions")
    public DirectorySuggestionsDto getSuggestions() {
        return directoryService.getSuggestions();
    }

    @GetMapping("/users/{id}/profile")
    public DirectoryMemberDto getUserProfile(@PathVariable("id") Integer id) {
        return directoryService.getUserProfile(id);
    }

    @PutMapping("/users/me/parcours")
    public DirectoryMemberDto updateMyParcours(
            @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
            @Valid @RequestBody ParcoursUpdateDto dto) {
        return directoryService.updateMyParcours(moi.userId(), dto);
    }
}
