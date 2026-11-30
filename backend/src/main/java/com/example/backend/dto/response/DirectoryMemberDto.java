package com.example.backend.dto.response;

import com.example.backend.entity.Role;
import com.example.backend.entity.User;

import java.util.List;

public record DirectoryMemberDto(
        Integer id,
        String prenom,
        String nom,
        String email,
        String ville,
        Role role,
        List<UserFormationDto> formations,
        List<UserExperienceDto> experiences
) {
    public static DirectoryMemberDto from(User user,
                                            List<UserFormationDto> formations,
                                            List<UserExperienceDto> experiences) {
        return new DirectoryMemberDto(
                user.getId(),
                user.getPrenom(),
                user.getNom(),
                user.getEmail(),
                user.getVille(),
                user.getRole(),
                formations,
                experiences
        );
    }
}
