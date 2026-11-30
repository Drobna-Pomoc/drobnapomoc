package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.token;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.TokenHasher;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Component
class Sha256TokenHasher implements TokenHasher {

    @Override
    public String hash(final String token) {
        try {
            final var digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (final NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }
}
