package com.drobnapomoc.drobnapomoc.contractor.domain;

import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.time.Instant;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(SoftAssertionsExtension.class)
class ContractorProfileTest {

    private static final Instant SUBMITTED_AT = Instant.parse("2026-11-28T10:00:00Z");

    private static ContractorProfile profileWithStatus(final ContractorVerificationStatus status) {
        return new ContractorProfile(
                42L,
                status,
                "Bio",
                "Note",
                status == ContractorVerificationStatus.REJECTED ? "Powód" : null,
                status == ContractorVerificationStatus.PENDING ? null : 6L,
                status == ContractorVerificationStatus.PENDING ? null : SUBMITTED_AT,
                SUBMITTED_AT,
                Set.of(1L),
                Set.of(2L)
        );
    }

    @Test
    void testTransitions_givenPendingProfile_shouldAllowApproveAndRejectOnly(final SoftAssertions softly) {
        // given
        final var profile = profileWithStatus(ContractorVerificationStatus.PENDING);

        // then
        softly.assertThat(profile.isApproved()).isFalse();
        softly.assertThat(profile.canBeApproved()).isTrue();
        softly.assertThat(profile.canBeRejected()).isTrue();
        softly.assertThat(profile.canBeSuspended()).isFalse();
        softly.assertThat(profile.canResubmit()).isFalse();
    }

    @Test
    void testTransitions_givenApprovedProfile_shouldAllowSuspendOnly(final SoftAssertions softly) {
        // given
        final var profile = profileWithStatus(ContractorVerificationStatus.APPROVED);

        // then
        softly.assertThat(profile.isApproved()).isTrue();
        softly.assertThat(profile.canBeApproved()).isFalse();
        softly.assertThat(profile.canBeRejected()).isFalse();
        softly.assertThat(profile.canBeSuspended()).isTrue();
        softly.assertThat(profile.canResubmit()).isFalse();
    }

    @Test
    void testTransitions_givenRejectedProfile_shouldAllowResubmitOnly(final SoftAssertions softly) {
        // given
        final var profile = profileWithStatus(ContractorVerificationStatus.REJECTED);

        // then
        softly.assertThat(profile.isApproved()).isFalse();
        softly.assertThat(profile.canBeApproved()).isFalse();
        softly.assertThat(profile.canBeRejected()).isFalse();
        softly.assertThat(profile.canBeSuspended()).isFalse();
        softly.assertThat(profile.canResubmit()).isTrue();
    }

    @Test
    void testTransitions_givenSuspendedProfile_shouldAllowApproveOnly(final SoftAssertions softly) {
        // given
        final var profile = profileWithStatus(ContractorVerificationStatus.SUSPENDED);

        // then
        softly.assertThat(profile.isApproved()).isFalse();
        softly.assertThat(profile.canBeApproved()).isTrue();
        softly.assertThat(profile.canBeRejected()).isFalse();
        softly.assertThat(profile.canBeSuspended()).isFalse();
        softly.assertThat(profile.canResubmit()).isFalse();
    }

    @Test
    void testConstructor_givenMutableSets_shouldExposeUnmodifiableCopies() {
        // given
        final var profile = profileWithStatus(ContractorVerificationStatus.APPROVED);

        // when & then
        assertThatThrownBy(() -> profile.categoryIds().add(99L))
                .isInstanceOf(UnsupportedOperationException.class);
        assertThatThrownBy(() -> profile.districtIds().add(99L))
                .isInstanceOf(UnsupportedOperationException.class);
    }
}
