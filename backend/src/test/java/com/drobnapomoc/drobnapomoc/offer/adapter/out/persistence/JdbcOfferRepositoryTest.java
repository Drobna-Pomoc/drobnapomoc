package com.drobnapomoc.drobnapomoc.offer.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.offer.domain.NewOffer;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ActiveOfferAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@RepositoryTest
@Import({JdbcOfferRepository.class, OfferRowMapper.class})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcOfferRepositoryTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final long NEW_REQUEST_ID = 1L;
    private static final long PRICED_REQUEST_ID = 2L;
    private static final long CONTRACTOR_ONE_ID = 3L;
    private static final long CONTRACTOR_TWO_ID = 4L;
    private static final Instant START = Instant.parse("2026-12-01T09:00:00Z");
    private static final Instant DECIDED_AT = Instant.parse("2026-11-28T14:00:00Z");

    @Autowired
    private JdbcOfferRepository repository;

    @Test
    void testCreate_givenValidNewOffer_shouldPersistAndMapContractorDetails(final SoftAssertions softly) {
        // given
        final var newOffer = new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, 60, "Szybki termin");

        // when
        final var created = repository.create(newOffer);

        // then
        softly.assertThat(created.id()).isPositive();
        softly.assertThat(created.serviceRequestId()).isEqualTo(NEW_REQUEST_ID);
        softly.assertThat(created.contractor().id()).isEqualTo(CONTRACTOR_ONE_ID);
        softly.assertThat(created.contractor().firstName()).isEqualTo("Czesław");
        softly.assertThat(created.contractor().lastName()).isEqualTo("Fachowiec");
        softly.assertThat(created.priceMinor()).isEqualTo(12000L);
        softly.assertThat(created.proposedStart()).isEqualTo(START);
        softly.assertThat(created.estimatedDurationMinutes()).isEqualTo(60);
        softly.assertThat(created.message()).isEqualTo("Szybki termin");
        softly.assertThat(created.status()).isEqualTo(OfferStatus.SUBMITTED);
        softly.assertThat(created.submittedAt()).isNotNull();
        softly.assertThat(created.decidedAt()).isNull();
        softly.assertThat(created.decidedVia()).isNull();
    }

    @Test
    void testCreate_givenSecondSubmittedOfferBySameContractor_shouldThrowActiveOfferAlreadyExistsException() {
        // given
        repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));

        // when & then
        assertThatThrownBy(() -> repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 11000L, START, null, null)))
                .isInstanceOf(ActiveOfferAlreadyExistsException.class);
    }

    @Test
    void testWithdraw_givenSubmittedOffer_shouldAllowResubmittingNewOffer(final SoftAssertions softly) {
        // given
        final var first = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));

        // when
        final var withdrawn = repository.withdraw(first.id(), DECIDED_AT);
        final var second = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 10500L, START, null, null));

        // then
        softly.assertThat(withdrawn).isTrue();
        softly.assertThat(repository.withdraw(first.id(), DECIDED_AT)).isFalse();
        softly.assertThat(repository.findById(first.id())).hasValueSatisfying(loaded -> {
            softly.assertThat(loaded.status()).isEqualTo(OfferStatus.WITHDRAWN);
            softly.assertThat(loaded.decidedAt()).isEqualTo(DECIDED_AT);
            softly.assertThat(loaded.decidedVia()).isNull();
        });
        softly.assertThat(second.id()).isGreaterThan(first.id());
        softly.assertThat(second.status()).isEqualTo(OfferStatus.SUBMITTED);
    }

    @Test
    void testFindByContractor_givenOptionalStatusFilter_shouldFilterAndOrderNewestFirst(final SoftAssertions softly) {
        // given
        final var first = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));
        repository.withdraw(first.id(), DECIDED_AT);
        final var second = repository.create(new NewOffer(PRICED_REQUEST_ID, CONTRACTOR_ONE_ID, 9500L, START, null, null));

        // when
        final var all = repository.findByContractor(CONTRACTOR_ONE_ID, null, FIRST_PAGE).items();
        final var onlySubmitted = repository.findByContractor(CONTRACTOR_ONE_ID, OfferStatus.SUBMITTED, FIRST_PAGE).items();

        // then
        softly.assertThat(all).extracting(Offer::id).containsExactly(second.id(), first.id());
        softly.assertThat(onlySubmitted).extracting(Offer::id).containsExactly(second.id());
    }

    @Test
    void testAcceptAndRejectOtherSubmitted_givenTwoSubmittedOffers_shouldAcceptOneAndRejectOther(final SoftAssertions softly) {
        // given
        final var offerOne = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));
        final var offerTwo = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_TWO_ID, 13000L, START, null, null));

        // when
        final var accepted = repository.accept(offerOne.id(), DECIDED_AT, DecisionChannel.APP);
        final var autoRejectedCount = repository.rejectOtherSubmitted(NEW_REQUEST_ID, offerOne.id(), DECIDED_AT);

        // then
        softly.assertThat(accepted).isTrue();
        softly.assertThat(autoRejectedCount).isEqualTo(1);
        softly.assertThat(repository.findByIdAndRequest(offerOne.id(), NEW_REQUEST_ID)).hasValueSatisfying(loaded -> {
            softly.assertThat(loaded.status()).isEqualTo(OfferStatus.ACCEPTED);
            softly.assertThat(loaded.decidedVia()).isEqualTo(DecisionChannel.APP);
        });
        softly.assertThat(repository.findByIdAndContractor(offerTwo.id(), CONTRACTOR_TWO_ID)).hasValueSatisfying(loaded -> {
            softly.assertThat(loaded.status()).isEqualTo(OfferStatus.REJECTED);
            softly.assertThat(loaded.decidedAt()).isEqualTo(DECIDED_AT);
            softly.assertThat(loaded.decidedVia()).isNull();
        });
    }

    @Test
    void testReject_givenSubmittedOffer_shouldSetRejectedStatusAndChannel(final SoftAssertions softly) {
        // given
        final var offer = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));

        // when
        final var rejected = repository.reject(offer.id(), DECIDED_AT, DecisionChannel.CONSULTANT);

        // then
        softly.assertThat(rejected).isTrue();
        softly.assertThat(repository.hasSubmittedOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID)).isFalse();
        softly.assertThat(repository.findByRequest(NEW_REQUEST_ID)).singleElement().satisfies(loaded -> {
            softly.assertThat(loaded.status()).isEqualTo(OfferStatus.REJECTED);
            softly.assertThat(loaded.decidedVia()).isEqualTo(DecisionChannel.CONSULTANT);
        });
    }

    @Test
    void testHasSubmittedOffer_givenActiveOffer_shouldReturnTrue() {
        // given
        repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));

        // when & then
        assertThat(repository.hasSubmittedOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID)).isTrue();
        assertThat(repository.hasSubmittedOffer(NEW_REQUEST_ID, CONTRACTOR_TWO_ID)).isFalse();
    }

    @Test
    void testCancelAccepted_givenAcceptedOffer_shouldMarkItCancelled(final SoftAssertions softly) {
        // given
        final var offer = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));
        repository.accept(offer.id(), DECIDED_AT, DecisionChannel.APP);
        final var cancelledAt = DECIDED_AT.plusSeconds(3600);

        // when
        final var cancelled = repository.cancelAccepted(offer.id(), cancelledAt);

        // then
        softly.assertThat(cancelled).isTrue();
        softly.assertThat(repository.findById(offer.id())).hasValueSatisfying(stored -> {
            softly.assertThat(stored.status()).isEqualTo(OfferStatus.CANCELLED);
            softly.assertThat(stored.decidedAt()).isEqualTo(cancelledAt);
        });
    }

    @Test
    void testCancelAccepted_givenSubmittedOffer_shouldReturnFalse() {
        // given
        final var offer = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));

        // when & then
        assertThat(repository.cancelAccepted(offer.id(), DECIDED_AT)).isFalse();
    }

    @Test
    void testCancelSubmittedForRequests_givenSubmittedAndWithdrawnOffers_shouldCancelOnlySubmitted(final SoftAssertions softly) {
        // given
        final var submitted = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_ONE_ID, 12000L, START, null, null));
        final var withdrawn = repository.create(new NewOffer(NEW_REQUEST_ID, CONTRACTOR_TWO_ID, 11000L, START, null, null));
        repository.withdraw(withdrawn.id(), DECIDED_AT);
        final var otherRequest = repository.create(new NewOffer(PRICED_REQUEST_ID, CONTRACTOR_ONE_ID, 9000L, START, null, null));
        final var closedAt = DECIDED_AT.plusSeconds(3600);

        // when
        final var cancelled = repository.cancelSubmittedForRequests(List.of(NEW_REQUEST_ID), closedAt);

        // then
        softly.assertThat(cancelled).isEqualTo(1);
        softly.assertThat(repository.findById(submitted.id())).hasValueSatisfying(offer -> {
            softly.assertThat(offer.status()).isEqualTo(OfferStatus.CANCELLED);
            softly.assertThat(offer.decidedAt()).isEqualTo(closedAt);
        });
        softly.assertThat(repository.findById(withdrawn.id()))
                .hasValueSatisfying(offer -> softly.assertThat(offer.status()).isEqualTo(OfferStatus.WITHDRAWN));
        softly.assertThat(repository.findById(otherRequest.id()))
                .hasValueSatisfying(offer -> softly.assertThat(offer.status()).isEqualTo(OfferStatus.SUBMITTED));
    }
}
