package com.example.backend.dto;

import jakarta.validation.constraints.Size;

public record OrganizerRequestDto(
        @Size(max = 1000) String message
) {
}
