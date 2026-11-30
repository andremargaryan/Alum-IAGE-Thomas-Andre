package com.example.backend.dto.response;

import com.example.backend.entity.UserExperience;

public record UserExperienceDto(
        Integer id,
        String poste,
        String entreprise,
        Integer anneeDebut,
        Integer anneeFin,
        String retourExperience
) {
    public static UserExperienceDto from(UserExperience exp) {
        return new UserExperienceDto(
                exp.getId(),
                exp.getPoste(),
                exp.getEntreprise(),
                exp.getAnneeDebut(),
                exp.getAnneeFin(),
                exp.getRetourExperience()
        );
    }
}
