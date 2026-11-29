package com.example.backend.controller;

import com.example.backend.dto.response.FavoriResponseDto;
import com.example.backend.security.JwtInterceptor;
import com.example.backend.security.UtilisateurConnecte;
import com.example.backend.service.FavoriService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FavoriController {

    private final FavoriService favoriService;

    @GetMapping("/favorites")
    public List<Integer> mesFavoris(@RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi) {
        return favoriService.listerMesFavoris(moi.userId());
    }

    @PostMapping("/posts/{id}/favorite")
    public FavoriResponseDto basculerFavori(@RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
                                            @PathVariable("id") Integer id) {
        return favoriService.basculerFavori(moi.userId(), id);
    }
}
