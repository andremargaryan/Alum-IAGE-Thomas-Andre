package com.example.backend.dto.response;

import java.util.List;

public record DirectorySuggestionsDto(
        List<String> formations,
        List<String> etablissements,
        List<String> postes,
        List<String> entreprises
) {
}
