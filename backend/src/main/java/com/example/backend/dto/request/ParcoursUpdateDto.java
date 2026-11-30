package com.example.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ParcoursUpdateDto(
        @NotNull @Valid List<FormationInput> formations,
        @NotNull @Valid List<ExperienceInput> experiences
) {
    public record FormationInput(
            @NotBlank @Size(max = 180) String intitule,
            @NotBlank @Size(max = 180) String etablissement,
            @NotNull @Min(1960) @Max(2100) Integer anneeDebut,
            @Min(1960) @Max(2100) Integer anneeFin
    ) {
    }

    public record ExperienceInput(
            @NotBlank @Size(max = 180) String poste,
            @NotBlank @Size(max = 180) String entreprise,
            @NotNull @Min(1960) @Max(2100) Integer anneeDebut,
            @Min(1960) @Max(2100) Integer anneeFin,
            @Size(max = 3000) String retourExperience
    ) {
    }
}
