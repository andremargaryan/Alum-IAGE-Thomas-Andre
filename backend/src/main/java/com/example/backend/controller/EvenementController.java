package com.example.backend.controller;

import com.example.backend.dto.request.PostEvenementCreateDto;
import com.example.backend.dto.request.PostEvenementUpdateDto;
import com.example.backend.dto.response.CategorieResponseDto;
import com.example.backend.dto.response.PostEvenementResponseDto;
import com.example.backend.security.JwtInterceptor;
import com.example.backend.security.UtilisateurConnecte;
import com.example.backend.service.EvenementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Événements : création (organisateurs et admins) et consultation (tout utilisateur connecté).
// Toutes ces routes demandent le jeton JWT (vérifié par JwtInterceptor).
@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class EvenementController {

    private final EvenementService evenementService;

    // L'auteur est l'utilisateur du jeton : impossible de créer un événement au nom de quelqu'un d'autre.
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)                                   // 201, ou 400 / 401 / 403
    public PostEvenementResponseDto creer(@RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
                                          @Valid @RequestBody PostEvenementCreateDto dto) {
        return evenementService.creerEvenement(moi.userId(), dto);
    }

    // Exemples : GET /api/events            -> tous les événements à venir
    //            GET /api/events?motCle=ia  -> ceux qui parlent d'IA
    //            GET /api/events?lieu=Paris&aVenir=false
    @GetMapping                                                           // 200
    public List<PostEvenementResponseDto> lister(@RequestParam(name = "motCle", required = false) String motCle,
                                                 @RequestParam(name = "lieu", required = false) String lieu,
                                                 @RequestParam(name = "categorieId", required = false) Integer categorieId,
                                                 @RequestParam(name = "aVenir", defaultValue = "true") boolean aVenir) {
        return evenementService.rechercher(motCle, lieu, categorieId, aVenir);
    }

    @PutMapping("/{id}")                                                  // 200, ou 400 / 403 / 404
    public PostEvenementResponseDto modifier(@PathVariable("id") Integer id,
                                             @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi,
                                             @Valid @RequestBody PostEvenementUpdateDto dto) {
        return evenementService.modifierEvenement(id, moi.userId(), dto);
    }

    @DeleteMapping("/{id}")                                               // 204, ou 403 / 404
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable("id") Integer id,
                          @RequestAttribute(JwtInterceptor.UTILISATEUR) UtilisateurConnecte moi) {
        evenementService.supprimerEvenement(id, moi.userId());
    }

    @GetMapping("/categories")                                            // 200
    public List<CategorieResponseDto> categories() {
        return evenementService.listerCategories();
    }

    @GetMapping("/{id}")                                                  // 200, ou 404
    public PostEvenementResponseDto detail(@PathVariable("id") Integer id) {
        return evenementService.getEvenement(id);
    }
}
