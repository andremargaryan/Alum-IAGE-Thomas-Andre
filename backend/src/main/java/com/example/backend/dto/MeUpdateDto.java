package com.example.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MeUpdateDto(
        @NotBlank @Size(max = 80) String prenom,
        @NotBlank @Size(max = 80) String nom,
        @NotBlank @Email @Size(max = 180) String email,
        @Size(max = 100) String ville,
        String motDePasse
) {
}
