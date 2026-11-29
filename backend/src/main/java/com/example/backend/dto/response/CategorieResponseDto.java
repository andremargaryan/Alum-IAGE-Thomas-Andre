package com.example.backend.dto.response;

import com.example.backend.entity.Categorie;

public record CategorieResponseDto(
        Integer id,
        String libelle
) {
    public static CategorieResponseDto from(Categorie categorie) {
        return new CategorieResponseDto(categorie.getId(), categorie.getLibelle());
    }
}
