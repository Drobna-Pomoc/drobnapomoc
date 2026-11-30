package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.NewAccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@RepositoryTest
@Import({JdbcAccessTokenRepository.class, AccessTokenRowMapper.class})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcAccessTokenRepositoryTest {

    private static final long ACCEPTED_REQUEST_ID = 3L;
    private static final long OPEN_REQUEST_ID = 2L;
    private static final long SEEDED_ASSIGNMENT_ID = 1L;
    private static final Instant CREATED_AT = Instant.parse("2026-12-01T12:00:00Z");
    private static final Instant NOW = Instant.parse("2026-12-02T12:00:00Z");
    private static final Instant EXPIRES_AT = Instant.parse("2026-12-15T12:00:00Z");

    @Autowired
    private JdbcAccessTokenRepository repository;

    @Test
    void testFindByHash_givenStoredToken_shouldReturnIt(final SoftAssertions softly) {
        // given
        final var id = repository.create(new NewAccessToken(
                hash('a'), TokenPurpose.CONFIRM_WORK, ACCEPTED_REQUEST_ID, SEEDED_ASSIGNMENT_ID, null, EXPIRES_AT, CREATED_AT));

        // when
        final var result = repository.findByHash(hash('a'));

        // then
        softly.assertThat(result).contains(new AccessToken(
                id, TokenPurpose.CONFIRM_WORK, ACCEPTED_REQUEST_ID, SEEDED_ASSIGNMENT_ID, null, EXPIRES_AT, null, null));
        softly.assertThat(repository.findByHash(hash('b'))).isEmpty();
    }

    @Test
    void testMarkUsed_givenSecondCall_shouldReturnFalse(final SoftAssertions softly) {
        // given
        final var id = repository.create(new NewAccessToken(
                hash('a'), TokenPurpose.CONFIRM_WORK, ACCEPTED_REQUEST_ID, SEEDED_ASSIGNMENT_ID, null, EXPIRES_AT, CREATED_AT));

        // when
        final var first = repository.markUsed(id, NOW);
        final var second = repository.markUsed(id, NOW);

        // then
        softly.assertThat(first).isTrue();
        softly.assertThat(second).isFalse();
        softly.assertThat(repository.findByHash(hash('a'))).get().extracting(AccessToken::usedAt).isEqualTo(NOW);
    }

    @Test
    void testMarkUsed_givenExpiredToken_shouldReturnFalse() {
        // given
        final var id = repository.create(new NewAccessToken(
                hash('a'), TokenPurpose.CONFIRM_WORK, ACCEPTED_REQUEST_ID, SEEDED_ASSIGNMENT_ID, null, NOW, CREATED_AT));

        // when / then
        assertThat(repository.markUsed(id, NOW)).isFalse();
    }

    @Test
    void testRevokeForRequests_givenTokens_shouldRevokeAllButTracking(final SoftAssertions softly) {
        // given
        repository.create(new NewAccessToken(
                hash('a'), TokenPurpose.REVIEW_OFFERS, OPEN_REQUEST_ID, null, null, EXPIRES_AT, CREATED_AT));
        repository.create(new NewAccessToken(
                hash('b'), TokenPurpose.TRACK_REQUEST, OPEN_REQUEST_ID, null, null, EXPIRES_AT, CREATED_AT));

        // when
        repository.revokeForRequests(List.of(OPEN_REQUEST_ID), NOW);

        // then
        softly.assertThat(repository.findByHash(hash('a'))).get().extracting(AccessToken::revokedAt).isEqualTo(NOW);
        softly.assertThat(repository.findByHash(hash('b'))).get().extracting(AccessToken::revokedAt).isNull();
    }

    @Test
    void testHasActive_givenUsableRevokedAndExpiredTokens_shouldOnlyCountUsable(final SoftAssertions softly) {
        // given
        repository.create(new NewAccessToken(
                hash('a'), TokenPurpose.REVIEW_OFFERS, OPEN_REQUEST_ID, null, null, NOW, CREATED_AT));

        // when / then
        softly.assertThat(repository.hasActive(OPEN_REQUEST_ID, TokenPurpose.REVIEW_OFFERS, NOW)).isFalse();

        repository.create(new NewAccessToken(
                hash('b'), TokenPurpose.REVIEW_OFFERS, OPEN_REQUEST_ID, null, null, EXPIRES_AT, CREATED_AT));
        softly.assertThat(repository.hasActive(OPEN_REQUEST_ID, TokenPurpose.REVIEW_OFFERS, NOW)).isTrue();
        softly.assertThat(repository.hasActive(OPEN_REQUEST_ID, TokenPurpose.TRACK_REQUEST, NOW)).isFalse();

        repository.revokeForRequests(List.of(OPEN_REQUEST_ID), NOW);
        softly.assertThat(repository.hasActive(OPEN_REQUEST_ID, TokenPurpose.REVIEW_OFFERS, NOW)).isFalse();
    }

    private static String hash(final char character) {
        return String.valueOf(character).repeat(64);
    }
}
