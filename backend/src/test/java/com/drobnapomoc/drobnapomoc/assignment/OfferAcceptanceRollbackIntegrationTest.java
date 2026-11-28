package com.drobnapomoc.drobnapomoc.assignment;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.OffersApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestStatusRest;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.VisitCodeGenerator;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.util.Objects;

import static org.mockito.BDDMockito.given;

/**
 * Guards the synchronous {@code OfferAcceptedListener}: when creating the assignment fails, the acceptance must roll
 * back too (an asynchronous or after-commit listener would leave an accepted offer without an assignment).
 */
class OfferAcceptanceRollbackIntegrationTest extends BaseIntegrationTest {

    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String MY_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_GET_MY_SERVICE_REQUEST;
    private static final String SUBMIT_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;
    private static final String MY_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_GET_MY_OFFER;
    private static final String ACCEPT_OFFER_PATH = BASE_PATH + OffersApi.PATH_ACCEPT_OFFER;

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validServiceRequestBody;

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validOfferBody;

    @MockitoBean
    private VisitCodeGenerator visitCodeGenerator;

    @Test
    void testAcceptOffer_givenAssignmentCreationFails_shouldRollBackAcceptance(final SoftAssertions softly) throws IOException {
        // given
        given(visitCodeGenerator.generate()).willReturn("abcd");
        final var client = registeredUser().browser();
        final var contractor = loggedInAs("seed.contractor1@example.com", "Zielony-Rower-42");
        final var request = Objects.requireNonNull(post(client, CREATE_REQUEST_PATH, validServiceRequestBody.getContentAsByteArray())
                .expectStatus().isCreated()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());
        final var offer = Objects.requireNonNull(post(contractor, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), request.getId())
                .expectStatus().isCreated()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());

        // when
        post(client, ACCEPT_OFFER_PATH, request.getId(), offer.getId()).expectStatus().is5xxServerError();

        // then
        final var storedOffer = Objects.requireNonNull(get(contractor, MY_OFFER_PATH, offer.getId())
                .expectStatus().isOk()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());
        final var storedRequest = Objects.requireNonNull(get(client, MY_REQUEST_PATH, request.getId())
                .expectStatus().isOk()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());
        softly.assertThat(storedOffer.getStatus()).isEqualTo(OfferStatusRest.SUBMITTED);
        softly.assertThat(storedRequest.getStatus()).isIn(ServiceRequestStatusRest.NEW, ServiceRequestStatusRest.PRICED);
    }
}
