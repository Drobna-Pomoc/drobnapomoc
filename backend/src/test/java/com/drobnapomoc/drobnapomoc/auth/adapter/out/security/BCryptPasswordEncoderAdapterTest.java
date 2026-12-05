package com.drobnapomoc.drobnapomoc.auth.adapter.out.security;

import com.drobnapomoc.drobnapomoc.shared.security.RestAccessDeniedHandler;
import com.drobnapomoc.drobnapomoc.shared.security.RestAuthenticationEntryPoint;
import com.drobnapomoc.drobnapomoc.shared.security.SecurityConfig;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.mock;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class BCryptPasswordEncoderAdapterTest {

    private static final String VALID_PHRASE = "Haslo123!";
    private static final String ENCODED_HASH = "$2a$10$encodedHash";

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private BCryptPasswordEncoderAdapter adapter;

    @Test
    void shouldEncodePassword() {
        // given
        given(passwordEncoder.encode(VALID_PHRASE)).willReturn(ENCODED_HASH);

        // when
        final var encoded = adapter.encode(VALID_PHRASE);

        // then
        assertThat(encoded).isEqualTo(ENCODED_HASH);
        then(passwordEncoder).should().encode(VALID_PHRASE);
    }

    @Test
    void testEncode_givenConfiguredEncoder_shouldPrefixHashWithBcrypt(final SoftAssertions softly) {
        // given
        final var encoder = new SecurityConfig(
                mock(RestAuthenticationEntryPoint.class), mock(RestAccessDeniedHandler.class)).passwordEncoder();

        // when
        final var hash = new BCryptPasswordEncoderAdapter(encoder).encode(VALID_PHRASE);

        // then
        softly.assertThat(hash).startsWith("{bcrypt}$2");
        softly.assertThat(encoder.matches(VALID_PHRASE, hash)).isTrue();
    }
}
