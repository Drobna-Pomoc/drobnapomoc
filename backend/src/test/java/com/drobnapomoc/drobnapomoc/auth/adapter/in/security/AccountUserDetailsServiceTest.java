package com.drobnapomoc.drobnapomoc.auth.adapter.in.security;

import com.drobnapomoc.drobnapomoc.auth.application.port.in.AccountLookupUseCase;
import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.auth.domain.AccountStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.security.AccountUserDetails;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.time.Instant;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class AccountUserDetailsServiceTest {

    private static final String EMAIL = "anna@example.com";
    private static final String HASH = "{bcrypt}$2a$10$hash";

    @Mock
    private AccountLookupUseCase accountLookup;

    @InjectMocks
    private AccountUserDetailsService service;

    @Test
    void testLoadUserByUsername_givenActiveAccount_shouldReturnIdHashAndRoles(final SoftAssertions softly) {
        // given
        given(accountLookup.findByEmail(EMAIL)).willReturn(Optional.of(account(AccountStatus.ACTIVE, null)));

        // when
        final var user = (AccountUserDetails) service.loadUserByUsername(EMAIL);

        // then
        softly.assertThat(user.getId()).isEqualTo(7L);
        softly.assertThat(user.getUsername()).isEqualTo(EMAIL);
        softly.assertThat(user.getPassword()).isEqualTo(HASH);
        softly.assertThat(user.isEnabled()).isTrue();
        softly.assertThat(user.getAuthorities()).extracting(GrantedAuthority::getAuthority)
                .containsExactlyInAnyOrder("ROLE_CLIENT", "ROLE_CONTRACTOR");
    }

    @Test
    void testLoadUserByUsername_givenSuspendedAccount_shouldReturnDisabledUser() {
        // given
        given(accountLookup.findByEmail(EMAIL)).willReturn(Optional.of(account(AccountStatus.SUSPENDED, null)));

        // when
        final var user = service.loadUserByUsername(EMAIL);

        // then
        assertThat(user.isEnabled()).isFalse();
    }

    @Test
    void testLoadUserByUsername_givenAnonymisedAccount_shouldThrowUsernameNotFound() {
        // given
        given(accountLookup.findByEmail(EMAIL))
                .willReturn(Optional.of(account(AccountStatus.ACTIVE, Instant.parse("2026-11-10T10:00:00Z"))));

        // when, then
        assertThatThrownBy(() -> service.loadUserByUsername(EMAIL)).isInstanceOf(UsernameNotFoundException.class);
    }

    @Test
    void testLoadUserByUsername_givenMissingAccount_shouldThrowUsernameNotFound() {
        // given
        given(accountLookup.findByEmail(EMAIL)).willReturn(Optional.empty());

        // when, then
        assertThatThrownBy(() -> service.loadUserByUsername(EMAIL)).isInstanceOf(UsernameNotFoundException.class);
    }

    private static Account account(final AccountStatus status, final @Nullable Instant anonymizedAt) {
        return new Account(7L, EMAIL, HASH, "Anna", "Kowalska", "+48600000001", status,
                Set.of(AccountRole.CLIENT, AccountRole.CONTRACTOR), null, anonymizedAt);
    }
}
