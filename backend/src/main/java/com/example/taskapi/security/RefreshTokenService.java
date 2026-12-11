package com.example.taskapi.security;

import com.example.taskapi.model.RefreshToken;
import com.example.taskapi.model.User;
import com.example.taskapi.repository.RefreshTokenRepository;
import com.example.taskapi.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.UUID;

@Service
public class RefreshTokenService {

    @Value("${app.jwt.refresh-expiration-ms}")
    private long refreshExpirationMs;

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository, UserRepository userRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public RefreshToken createRefreshToken(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        RefreshToken refreshToken = new RefreshToken(
                UUID.randomUUID().toString(),
                Instant.now().plusMillis(refreshExpirationMs),
                user
        );
        return refreshTokenRepository.save(refreshToken);
    }

    @Transactional
    public RefreshToken rotateRefreshToken(String requestToken) {
        RefreshToken existingToken = refreshTokenRepository.findByToken(requestToken)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or already rotated refresh token"));

        if (existingToken.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(existingToken);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired. Please sign in again.");
        }

        User user = existingToken.getUser();
        refreshTokenRepository.delete(existingToken);

        RefreshToken rotatedToken = new RefreshToken(
                UUID.randomUUID().toString(),
                Instant.now().plusMillis(refreshExpirationMs),
                user
        );
        return refreshTokenRepository.save(rotatedToken);
    }
}