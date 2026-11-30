package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.OfferLinksApi;
import com.drobnapomoc.drobnapomoc.api.OfferLinksApiController;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferListRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AcceptLinkOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListLinkOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.RejectLinkOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferContractor;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotSubmittedException;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@WebMvcTest(OfferLinksApiController.class)
@Import({OfferLinksApiDelegateImpl.class, OfferWebMapperImpl.class, OfferExceptionHandler.class})
class OfferLinksControllerTest extends BaseControllerTest {

    private static final String LIST_PATH = BASE_PATH + OfferLinksApi.PATH_LIST_LINK_OFFERS;
    private static final String ACCEPT_PATH = BASE_PATH + OfferLinksApi.PATH_ACCEPT_LINK_OFFER;
    private static final String REJECT_PATH = BASE_PATH + OfferLinksApi.PATH_REJECT_LINK_OFFER;
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final long OFFER_ID = 512L;
    private static final Instant NOW = Instant.parse("2026-11-28T12:00:00Z");

    @MockitoBean
    private ListLinkOffersUseCase listUseCase;

    @MockitoBean
    private AcceptLinkOfferUseCase acceptUseCase;

    @MockitoBean
    private RejectLinkOfferUseCase rejectUseCase;

    @Test
    void testListLinkOffers_givenUsableLinkWithoutSession_shouldReturnOffersWithFirstNameOnly(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(listUseCase.listForLink(TOKEN)).willReturn(List.of(offer(OfferStatus.SUBMITTED)));

        // when
        final var result = getAnonymous(LIST_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(json(result)).doesNotContain("Fachowiec").doesNotContain("serviceRequestId");
        final var offers = body(result, LinkOfferListRest.class).getData();
        softly.assertThat(offers).hasSize(1);
        softly.assertThat(offers.getFirst().getContractor().getFirstName()).isEqualTo("Czesław");
        softly.assertThat(offers.getFirst().getPriceMinor()).isEqualTo(12000L);
    }

    @Test
    void testListLinkOffers_givenMalformedToken_shouldReturnBadRequest() {
        // when
        final var result = getAnonymous(LIST_PATH, "abc");

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void testListLinkOffers_givenUnknownToken_shouldReturnNotFound() {
        // given
        given(listUseCase.listForLink(TOKEN)).willThrow(new AccessLinkNotFoundException());

        // when
        final var result = getAnonymous(LIST_PATH, TOKEN);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testAcceptLinkOffer_givenUsableLink_shouldReturnAcceptedOffer() throws IOException {
        // given
        given(acceptUseCase.acceptThroughLink(TOKEN, OFFER_ID)).willReturn(offer(OfferStatus.ACCEPTED));

        // when
        final var result = postActionAnonymous(ACCEPT_PATH, TOKEN, OFFER_ID);

        // then
        assertThat(body(result, LinkOfferRest.class).getStatus()).isEqualTo(OfferStatusRest.ACCEPTED);
    }

    @Test
    void testAcceptLinkOffer_givenUsedLink_shouldReturnGone(final SoftAssertions softly) throws IOException {
        // given
        given(acceptUseCase.acceptThroughLink(TOKEN, OFFER_ID)).willThrow(new AccessLinkExpiredException());

        // when
        final var result = postActionAnonymous(ACCEPT_PATH, TOKEN, OFFER_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.GONE);
        softly.assertThat(error(result).getCode()).isEqualTo("LINK_EXPIRED");
    }

    @Test
    void testAcceptLinkOffer_givenOfferNoLongerSubmitted_shouldReturnConflict() {
        // given
        given(acceptUseCase.acceptThroughLink(TOKEN, OFFER_ID)).willThrow(new OfferNotSubmittedException(OFFER_ID));

        // when
        final var result = postActionAnonymous(ACCEPT_PATH, TOKEN, OFFER_ID);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void testAcceptLinkOffer_givenNoCsrfToken_shouldReturnForbidden() {
        // when
        final var result = mockMvc.post().uri(ACCEPT_PATH, TOKEN, OFFER_ID).exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testRejectLinkOffer_givenUsableLink_shouldReturnRejectedOffer() throws IOException {
        // given
        given(rejectUseCase.rejectThroughLink(TOKEN, OFFER_ID)).willReturn(offer(OfferStatus.REJECTED));

        // when
        final var result = postActionAnonymous(REJECT_PATH, TOKEN, OFFER_ID);

        // then
        assertThat(body(result, LinkOfferRest.class).getStatus()).isEqualTo(OfferStatusRest.REJECTED);
    }

    private static Offer offer(final OfferStatus status) {
        final var decided = status != OfferStatus.SUBMITTED;
        return new Offer(
                OFFER_ID, 1024L, new OfferContractor(42L, "Czesław", "Fachowiec"), 12000L,
                Instant.parse("2026-12-01T10:00:00Z"), 60, "Mogę przyjechać", status, NOW,
                decided ? NOW : null, decided ? DecisionChannel.LINK : null
        );
    }
}
