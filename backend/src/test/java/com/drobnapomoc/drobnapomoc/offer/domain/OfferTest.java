package com.drobnapomoc.drobnapomoc.offer.domain;

import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.time.Instant;

@ExtendWith(SoftAssertionsExtension.class)
class OfferTest {

    private static final Instant START = Instant.parse("2026-12-01T09:00:00Z");
    private static final Instant SUBMITTED_AT = Instant.parse("2026-11-28T10:00:00Z");
    private static final OfferContractor CONTRACTOR = new OfferContractor(42L, "Czesław", "Fachowiec");

    @Test
    void testIsSubmitted_givenSubmittedAndOtherStatuses_shouldReturnExpectedFlag(final SoftAssertions softly) {
        // given
        final var submitted = new Offer(1L, 10L, CONTRACTOR, 12000L, START, 60, "OK", OfferStatus.SUBMITTED, SUBMITTED_AT, null, null);
        final var accepted = new Offer(2L, 10L, CONTRACTOR, 12000L, START, null, null, OfferStatus.ACCEPTED, SUBMITTED_AT, SUBMITTED_AT, DecisionChannel.APP);
        final var withdrawn = new Offer(3L, 10L, CONTRACTOR, 12000L, START, null, null, OfferStatus.WITHDRAWN, SUBMITTED_AT, SUBMITTED_AT, null);

        // when & then
        softly.assertThat(submitted.isSubmitted()).isTrue();
        softly.assertThat(accepted.isSubmitted()).isFalse();
        softly.assertThat(withdrawn.isSubmitted()).isFalse();
    }

    @Test
    void testOfferContractor_givenInvalidArguments_shouldThrowIllegalArgument(final SoftAssertions softly) {
        // when & then
        softly.assertThatThrownBy(() -> new OfferContractor(0L, "Jan", "Kowalski"))
                .isInstanceOf(IllegalArgumentException.class);
        softly.assertThatThrownBy(() -> new OfferContractor(1L, "   ", "Kowalski"))
                .isInstanceOf(IllegalArgumentException.class);
        softly.assertThatThrownBy(() -> new OfferContractor(1L, "Jan", ""))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void testOffer_givenNonPositivePriceOrDuration_shouldThrowIllegalArgument(final SoftAssertions softly) {
        // when & then
        softly.assertThatThrownBy(() -> new Offer(1L, 10L, CONTRACTOR, 0L, START, 60, null, OfferStatus.SUBMITTED, SUBMITTED_AT, null, null))
                .isInstanceOf(IllegalArgumentException.class);
        softly.assertThatThrownBy(() -> new Offer(1L, 10L, CONTRACTOR, 1000L, START, 0, null, OfferStatus.SUBMITTED, SUBMITTED_AT, null, null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void testNewOffer_givenInvalidArguments_shouldThrowIllegalArgument(final SoftAssertions softly) {
        // when & then
        softly.assertThatThrownBy(() -> new NewOffer(0L, 42L, 1000L, START, 60, null))
                .isInstanceOf(IllegalArgumentException.class);
        softly.assertThatThrownBy(() -> new NewOffer(10L, 0L, 1000L, START, 60, null))
                .isInstanceOf(IllegalArgumentException.class);
        softly.assertThatThrownBy(() -> new NewOffer(10L, 42L, -100L, START, 60, null))
                .isInstanceOf(IllegalArgumentException.class);
        softly.assertThatThrownBy(() -> new NewOffer(10L, 42L, 1000L, START, -5, null))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
