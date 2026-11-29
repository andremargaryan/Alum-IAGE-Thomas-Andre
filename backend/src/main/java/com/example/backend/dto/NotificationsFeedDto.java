package com.example.backend.dto;

import java.util.List;

public record NotificationsFeedDto(
        List<NotificationResponseDto> notifications,
        long unreadCount
) {
}
