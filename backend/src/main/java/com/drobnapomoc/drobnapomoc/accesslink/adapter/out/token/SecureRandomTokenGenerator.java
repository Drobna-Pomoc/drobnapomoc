package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.token;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.TokenGenerator;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.Base64;

/** 32 random bytes as Base64URL without padding (43 characters). */
@Component
class SecureRandomTokenGenerator implements TokenGenerator {

    private static final int TOKEN_BYTES = 32;

    private final SecureRandom random = new SecureRandom();

    @Override
    public String generate() {
        final var bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
