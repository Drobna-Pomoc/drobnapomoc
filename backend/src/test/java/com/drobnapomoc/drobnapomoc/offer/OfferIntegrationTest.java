package com.drobnapomoc.drobnapomoc.offer;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AdminOffersApi;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.ContractorServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.OffersApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.DecisionChannelRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferListRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestStatusRest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;

import java.io.IOException;
import java.util.Objects;

class OfferIntegrationTest extends BaseIntegrationTest {

    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String MY_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_GET_MY_SERVICE_REQUEST;
    private static final String OPEN_REQUEST_PATH = BASE_PATH + ContractorServiceRequestsApi.PATH_GET_OPEN_SERVICE_REQUEST;
    private static final String SUBMIT_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;
    private static final String MY_OFFERS_PATH = BASE_PATH + ContractorOffersApi.PATH_LIST_MY_OFFERS;
    private static final String WITHDRAW_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_WITHDRAW_OFFER;
    private static final String MY_REQUEST_OFFERS_PATH = BASE_PATH + OffersApi.PATH_LIST_OFFERS_FOR_MY_SERVICE_REQUEST;
    private static final String ACCEPT_OFFER_PATH = BASE_PATH + OffersApi.PATH_ACCEPT_OFFER;
    private static final String REJECT_OFFER_PATH = BASE_PATH + OffersApi.PATH_REJECT_OFFER;
    private static final String ADMIN_ACCEPT_PATH = BASE_PATH + AdminOffersApi.PATH_ADMIN_ACCEPT_OFFER;

    private static final String SEED_PHRASE = "Zielony-Rower-42";
    private static final String CONTRACTOR_ONE_EMAIL = "seed.contractor1@example.com";
    private static final String CONTRACTOR_TWO_EMAIL = "seed.contractor2@example.com";
    private static final String CONSULTANT_EMAIL = "seed.consultant@example.com";

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validServiceRequestBody;

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validOfferBody;

    @Value("classpath:json/offer/submit-offer/with-optional-fields.json")
    private Resource secondOfferBody;

    @Test
    void testSubmitWithdrawAndResubmit_givenApprovedContractor_shouldEnforceSingleActiveOffer(final SoftAssertions softly) throws IOException {
        // given
        final var client = registeredUser().browser();
        final var contractor = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var request = createServiceRequest(client);

        // when
        final var first = submitOffer(contractor, request.getId(), validOfferBody);
        final var duplicateError = Objects.requireNonNull(post(contractor, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), request.getId())
                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());
        final var withdrawn = Objects.requireNonNull(post(contractor, WITHDRAW_OFFER_PATH, first.getId())
                .expectStatus().isOk()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());
        final var resubmitted = submitOffer(contractor, request.getId(), secondOfferBody);
        final var mySubmitted = Objects.requireNonNull(get(contractor, MY_OFFERS_PATH + "?status=SUBMITTED")
                .expectStatus().isOk()
                .expectBody(OfferListRest.class)
                .returnResult()
                .getResponseBody()).getData();

        // then
        softly.assertThat(first.getStatus()).isEqualTo(OfferStatusRest.SUBMITTED);
        softly.assertThat(first.getContractor().getFirstName()).isEqualTo("Czesław");
        softly.assertThat(duplicateError.getCode()).isEqualTo("ACTIVE_OFFER_EXISTS");
        softly.assertThat(withdrawn.getStatus()).isEqualTo(OfferStatusRest.WITHDRAWN);
        softly.assertThat(resubmitted.getStatus()).isEqualTo(OfferStatusRest.SUBMITTED);
        softly.assertThat(mySubmitted).extracting(OfferRest::getId)
                .contains(resubmitted.getId())
                .doesNotContain(first.getId());
    }

    @Test
    void testSubmitOffer_givenOwnServiceRequest_shouldReturnConflict(final SoftAssertions softly) throws IOException {
        // given
        final var contractor = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var ownRequest = createServiceRequest(contractor);

        // when
        final var error = Objects.requireNonNull(post(contractor, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), ownRequest.getId())
                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());

        // then
        softly.assertThat(error.getCode()).isEqualTo("OWN_SERVICE_REQUEST");
    }

    @Test
    void testAcceptOffer_givenTwoSubmittedOffers_shouldAcceptChosenRejectOtherAndCloseRequest(final SoftAssertions softly) throws IOException {
        // given
        final var client = registeredUser().browser();
        final var contractorOne = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var contractorTwo = loggedInAs(CONTRACTOR_TWO_EMAIL, SEED_PHRASE);
        final var request = createServiceRequest(client);
        final var offerOne = submitOffer(contractorOne, request.getId(), validOfferBody);
        final var offerTwo = submitOffer(contractorTwo, request.getId(), secondOfferBody);

        // when
        final var accepted = Objects.requireNonNull(post(client, ACCEPT_OFFER_PATH, request.getId(), offerOne.getId())
                .expectStatus().isOk()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());
        final var allOffers = Objects.requireNonNull(get(client, MY_REQUEST_OFFERS_PATH, request.getId())
                .expectStatus().isOk()
                .expectBody(OfferListRest.class)
                .returnResult()
                .getResponseBody()).getData();
        final var updatedRequest = Objects.requireNonNull(get(client, MY_REQUEST_PATH, request.getId())
                .expectStatus().isOk()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());

        // then
        softly.assertThat(accepted.getStatus()).isEqualTo(OfferStatusRest.ACCEPTED);
        softly.assertThat(accepted.getDecidedVia()).isEqualTo(DecisionChannelRest.APP);
        softly.assertThat(allOffers)
                .filteredOn(o -> o.getId().equals(offerTwo.getId()))
                .singleElement()
                .satisfies(other -> {
                    softly.assertThat(other.getStatus()).isEqualTo(OfferStatusRest.REJECTED);
                    softly.assertThat(other.getDecidedAt()).isNotNull();
                });
        softly.assertThat(updatedRequest.getStatus()).isEqualTo(ServiceRequestStatusRest.ACCEPTED);
        get(contractorOne, OPEN_REQUEST_PATH, request.getId()).expectStatus().isNotFound();
    }

    @Test
    void testRejectAndAdminAccept_givenSubmittedOffers_shouldRecordExpectedChannels(final SoftAssertions softly) throws IOException {
        // given
        final var client = registeredUser().browser();
        final var contractorOne = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var contractorTwo = loggedInAs(CONTRACTOR_TWO_EMAIL, SEED_PHRASE);
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var request = createServiceRequest(client);
        final var offerOne = submitOffer(contractorOne, request.getId(), validOfferBody);
        final var offerTwo = submitOffer(contractorTwo, request.getId(), secondOfferBody);

        // when
        final var rejected = Objects.requireNonNull(post(client, REJECT_OFFER_PATH, request.getId(), offerOne.getId())
                .expectStatus().isOk()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());
        final var acceptedByConsultant = Objects.requireNonNull(post(consultant, ADMIN_ACCEPT_PATH, request.getId(), offerTwo.getId())
                .expectStatus().isOk()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());

        // then
        softly.assertThat(rejected.getStatus()).isEqualTo(OfferStatusRest.REJECTED);
        softly.assertThat(rejected.getDecidedVia()).isEqualTo(DecisionChannelRest.APP);
        softly.assertThat(acceptedByConsultant.getStatus()).isEqualTo(OfferStatusRest.ACCEPTED);
        softly.assertThat(acceptedByConsultant.getDecidedVia()).isEqualTo(DecisionChannelRest.CONSULTANT);
    }

    private ServiceRequestRest createServiceRequest(final Browser browser) throws IOException {
        return Objects.requireNonNull(post(browser, CREATE_REQUEST_PATH, validServiceRequestBody.getContentAsByteArray())
                .expectStatus().isCreated()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());
    }

    private OfferRest submitOffer(final Browser browser, final long serviceRequestId, final Resource body) throws IOException {
        return Objects.requireNonNull(post(browser, SUBMIT_OFFER_PATH, body.getContentAsByteArray(), serviceRequestId)
                .expectStatus().isCreated()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());
    }
}
