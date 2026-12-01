package com.drobnapomoc.drobnapomoc.accesslink.application.service;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.AccessTokenRepository;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.TokenGenerator;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.TokenHasher;
import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessGrant;
import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.NewAccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class AccessLinkServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-01T12:00:00Z");
    private static final Instant EXPIRES_AT = Instant.parse("2026-12-15T12:00:00Z");
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final String HASH = "a".repeat(64);
    private static final long TOKEN_ID = 7L;
    private static final long REQUEST_ID = 3L;
    private static final long ASSIGNMENT_ID = 1L;

    @Mock
    private AccessTokenRepository repository;

    @Mock
    private TokenGenerator tokenGenerator;

    @Mock
    private TokenHasher tokenHasher;

    private AccessLinkService service;

    @BeforeEach
    void setUp() {
        service = new AccessLinkService(repository, tokenGenerator, tokenHasher, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void testIssue_givenPurpose_shouldStoreHashAndReturnRawToken() {
        // given
        given(tokenGenerator.generate()).willReturn(TOKEN);
        given(tokenHasher.hash(TOKEN)).willReturn(HASH);

        // when
        final var result = service.issue(TokenPurpose.CONFIRM_WORK, REQUEST_ID, ASSIGNMENT_ID, EXPIRES_AT);

        // then
        assertThat(result).isEqualTo(TOKEN);
        then(repository).should().create(new NewAccessToken(
                HASH, TokenPurpose.CONFIRM_WORK, REQUEST_ID, ASSIGNMENT_ID, null, EXPIRES_AT, NOW));
    }

    @Test
    void testIssueForCaregiverLink_givenLinkId_shouldStoreConfirmCaregiverToken() {
        // given
        given(tokenGenerator.generate()).willReturn(TOKEN);
        given(tokenHasher.hash(TOKEN)).willReturn(HASH);

        // when
        final var result = service.issueForCaregiverLink(42L, EXPIRES_AT);

        // then
        assertThat(result).isEqualTo(TOKEN);
        then(repository).should().create(new NewAccessToken(
                HASH, TokenPurpose.CONFIRM_CAREGIVER, null, null, 42L, EXPIRES_AT, NOW));
    }

    @Test
    void testVerify_givenUnknownHash_shouldThrowNotFound() {
        // given
        given(tokenHasher.hash(TOKEN)).willReturn(HASH);
        given(repository.findByHash(HASH)).willReturn(Optional.empty());

        // when / then
        assertThatThrownBy(() -> service.verify(TOKEN, Set.of(TokenPurpose.CONFIRM_WORK)))
                .isInstanceOf(AccessLinkNotFoundException.class);
    }

    @Test
    void testVerify_givenPurposeNotAllowed_shouldThrowNotFound() {
        // given
        givenStored(token(TokenPurpose.REVIEW_OFFERS, EXPIRES_AT, null, null));

        // when / then
        assertThatThrownBy(() -> service.verify(TOKEN, Set.of(TokenPurpose.CONFIRM_WORK)))
                .isInstanceOf(AccessLinkNotFoundException.class);
    }

    @Test
    void testVerify_givenExpired_shouldThrowExpired() {
        // given
        givenStored(token(TokenPurpose.CONFIRM_WORK, NOW, null, null));

        // when / then
        assertThatThrownBy(() -> service.verify(TOKEN, Set.of(TokenPurpose.CONFIRM_WORK)))
                .isInstanceOf(AccessLinkExpiredException.class);
    }

    @Test
    void testVerify_givenUsed_shouldThrowExpired() {
        // given
        givenStored(token(TokenPurpose.CONFIRM_WORK, EXPIRES_AT, NOW.minusSeconds(60), null));

        // when / then
        assertThatThrownBy(() -> service.verify(TOKEN, Set.of(TokenPurpose.CONFIRM_WORK)))
                .isInstanceOf(AccessLinkExpiredException.class);
    }

    @Test
    void testVerify_givenRevoked_shouldThrowExpired() {
        // given
        givenStored(token(TokenPurpose.CONFIRM_WORK, EXPIRES_AT, null, NOW.minusSeconds(60)));

        // when / then
        assertThatThrownBy(() -> service.verify(TOKEN, Set.of(TokenPurpose.CONFIRM_WORK)))
                .isInstanceOf(AccessLinkExpiredException.class);
    }

    @Test
    void testVerify_givenUsableToken_shouldReturnGrant() {
        // given
        givenStored(token(TokenPurpose.CONFIRM_WORK, EXPIRES_AT, null, null));

        // when
        final var result = service.verify(TOKEN, Set.of(TokenPurpose.CONFIRM_WORK, TokenPurpose.TRACK_REQUEST));

        // then
        assertThat(result).isEqualTo(
                new AccessGrant(TOKEN_ID, TokenPurpose.CONFIRM_WORK, REQUEST_ID, ASSIGNMENT_ID, null, EXPIRES_AT));
    }

    @Test
    void testResolve_givenUsableToken_shouldReturnGrantOfAnyPurpose() {
        // given
        givenStored(token(TokenPurpose.TRACK_REQUEST, EXPIRES_AT, null, null));

        // when
        final var result = service.resolve(TOKEN);

        // then
        assertThat(result.purpose()).isEqualTo(TokenPurpose.TRACK_REQUEST);
    }

    @Test
    void testMarkUsed_givenTokenNoLongerUsable_shouldThrowExpired() {
        // given
        given(repository.markUsed(TOKEN_ID, NOW)).willReturn(false);

        // when / then
        assertThatThrownBy(() -> service.markUsed(TOKEN_ID)).isInstanceOf(AccessLinkExpiredException.class);
    }

    @Test
    void testHasActive_givenActiveToken_shouldReturnTrue() {
        // given
        given(repository.hasActive(REQUEST_ID, TokenPurpose.REVIEW_OFFERS, NOW)).willReturn(true);

        // when / then
        assertThat(service.hasActive(REQUEST_ID, TokenPurpose.REVIEW_OFFERS)).isTrue();
    }

    @Test
    void testRevokeForRequests_givenIds_shouldRevokeThem() {
        // when
        service.revokeForRequests(List.of(1L, 2L), NOW);

        // then
        then(repository).should().revokeForRequests(List.of(1L, 2L), NOW);
    }

    @Test
    void testRevokeForCaregiverLink_givenLinkId_shouldDelegateToRepository() {
        // when
        service.revokeForCaregiverLink(42L, NOW);

        // then
        then(repository).should().revokeForCaregiverLink(42L, NOW);
    }

    private void givenStored(final AccessToken token) {
        given(tokenHasher.hash(TOKEN)).willReturn(HASH);
        given(repository.findByHash(HASH)).willReturn(Optional.of(token));
    }

    private static AccessToken token(
            final TokenPurpose purpose,
            final Instant expiresAt,
            final @Nullable Instant usedAt,
            final @Nullable Instant revokedAt
    ) {
        final Long assignmentId = purpose == TokenPurpose.CONFIRM_WORK ? ASSIGNMENT_ID : null;
        return new AccessToken(TOKEN_ID, purpose, REQUEST_ID, assignmentId, null, expiresAt, usedAt, revokedAt);
    }
}
