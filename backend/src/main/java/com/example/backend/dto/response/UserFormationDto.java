package com.example.backend.dto.response;

import com.example.backend.entity.UserFormation;

public record UserFormationDto(
        Integer id,
        String intitule,
        String etablissement,
        Integer anneeDebut,
        Integer anneeFin
) {
    public static UserFormationDto from(UserFormation formation) {
        return new UserFormationDto(
                formation.getId(),
                formation.getIntitule(),
                formation.getEtablissement(),
                formation.getAnneeDebut(),
                formation.getAnneeFin()
        );
    }
}
