package com.example.taskapi.dto;

public record AuthResponse(String token, String refreshToken, String username) {}