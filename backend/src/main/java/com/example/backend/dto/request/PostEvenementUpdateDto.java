package com.example.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class PostEvenementUpdateDto {

    @NotBlank
    @Size(max = 200)
    private String titre;

    @NotBlank
    private String description;

    @NotNull
    private Integer categorieId;

    @NotNull
    private LocalDateTime dateEvenement;

    @NotBlank
    @Size(max = 150)
    private String lieu;

    @NotBlank
    @Size(max = 255)
    private String adresse;

    @Positive
    private Integer capaciteMax;
}
