package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.token;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SecureRandomTokenGeneratorTest {

    @Test
    void testGenerate_givenTwoCalls_shouldReturnDistinctBase64UrlTokensOf43Chars() {
        // given
        final var generator = new SecureRandomTokenGenerator();

        // when
        final var first = generator.generate();
        final var second = generator.generate();

        // then
        assertThat(first).matches("^[A-Za-z0-9_-]{43}$").isNotEqualTo(second);
    }
}
