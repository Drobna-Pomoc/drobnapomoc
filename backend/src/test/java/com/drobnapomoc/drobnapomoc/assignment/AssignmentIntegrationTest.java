package com.drobnapomoc.drobnapomoc.assignment;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.OffersApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentListRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.DecisionChannelRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestStatusRest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.client.RestTestClient;

import java.io.IOException;
import java.util.Objects;

class AssignmentIntegrationTest extends BaseIntegrationTest {

    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String MY_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_GET_MY_SERVICE_REQUEST;
    private static final String SUBMIT_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;
    private static final String MY_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_GET_MY_OFFER;
    private static final String ACCEPT_OFFER_PATH = BASE_PATH + OffersApi.PATH_ACCEPT_OFFER;
    private static final String MY_REQUEST_ASSIGNMENT_PATH = BASE_PATH + AssignmentsApi.PATH_GET_MY_SERVICE_REQUEST_ASSIGNMENT;
    private static final String MY_REQUEST_WORK_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_WORK_ON_MY_SERVICE_REQUEST;
    private static final String MY_REQUEST_QUALITY_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_QUALITY_ON_MY_SERVICE_REQUEST;
    private static final String MY_REQUEST_CANCEL_PATH = BASE_PATH + AssignmentsApi.PATH_CANCEL_MY_SERVICE_REQUEST_ASSIGNMENT;
    private static final String MY_ASSIGNMENTS_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_LIST_MY_ASSIGNMENTS;
    private static final String MY_ASSIGNMENT_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_GET_MY_ASSIGNMENT;
    private static final String START_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_START_MY_ASSIGNMENT;
    private static final String ADMIN_ASSIGNMENT_PATH = BASE_PATH + AdminAssignmentsApi.PATH_GET_ASSIGNMENT;
    private static final String ADMIN_CANCEL_PATH = BASE_PATH + AdminAssignmentsApi.PATH_ADMIN_CANCEL_ASSIGNMENT;

    private static final String SEED_PHRASE = "Zielony-Rower-42";
    private static final String CONTRACTOR_ONE_EMAIL = "seed.contractor1@example.com";
    private static final String CONSULTANT_EMAIL = "seed.consultant@example.com";

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validServiceRequestBody;

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validOfferBody;

    @Value("classpath:json/assignment/work-confirmation/done.json")
    private Resource workDoneBody;

    @Value("classpath:json/assignment/work-confirmation/not-done.json")
    private Resource workNotDoneBody;

    @Value("classpath:json/assignment/quality-confirmation/ok.json")
    private Resource qualityOkBody;

    @Value("classpath:json/assignment/cancel-assignment/valid.json")
    private Resource cancelBody;

    @Test
    void testAcceptStartAndConfirm_givenSubmittedOffer_shouldCompleteAssignment(final SoftAssertions softly) throws IOException {
        // given
        final var client = registeredUser().browser();
        final var contractor = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var request = createServiceRequest(client);
        final var offer = submitOffer(contractor, request.getId());

        // when
        post(client, ACCEPT_OFFER_PATH, request.getId(), offer.getId()).expectStatus().isOk();
        final var forCreator = assignment(get(client, MY_REQUEST_ASSIGNMENT_PATH, request.getId()));
        final var forContractor = assignment(get(contractor, MY_ASSIGNMENT_PATH, forCreator.getId()));
        final var forConsultant = assignment(get(consultant, ADMIN_ASSIGNMENT_PATH, forCreator.getId()));
        final var started = assignment(post(contractor, START_PATH, forCreator.getId()));
        final var workConfirmed = assignment(post(client, MY_REQUEST_WORK_PATH, workDoneBody.getContentAsByteArray(), request.getId()));
        final var completed = assignment(post(client, MY_REQUEST_QUALITY_PATH, qualityOkBody.getContentAsByteArray(), request.getId()));
        final var finalRequest = serviceRequest(client, request.getId());

        // then
        softly.assertThat(forCreator.getStatus()).isEqualTo(AssignmentStatusRest.ASSIGNED);
        softly.assertThat(forCreator.getOfferId()).isEqualTo(offer.getId());
        softly.assertThat(forCreator.getPriceMinor()).isEqualTo(offer.getPriceMinor());
        softly.assertThat(forCreator.getScheduledStart()).isEqualTo(offer.getProposedStart());
        softly.assertThat(forCreator.getVisitCode()).matches("^[0-9]{4}$");
        softly.assertThat(forCreator.getContractor().getFirstName()).isEqualTo("Czesław");
        softly.assertThat(forContractor).isEqualTo(forCreator);
        softly.assertThat(forConsultant).isEqualTo(forCreator);
        softly.assertThat(forContractor.getClient()).isNotNull();
        softly.assertThat(started.getStatus()).isEqualTo(AssignmentStatusRest.IN_PROGRESS);
        softly.assertThat(started.getStartedAt()).isNotNull();
        softly.assertThat(workConfirmed.getStatus()).isEqualTo(AssignmentStatusRest.WORK_CONFIRMED);
        softly.assertThat(workConfirmed.getWorkDoneVia()).isEqualTo(DecisionChannelRest.APP);
        softly.assertThat(completed.getStatus()).isEqualTo(AssignmentStatusRest.COMPLETED);
        softly.assertThat(completed.getQualityOk()).isTrue();
        softly.assertThat(finalRequest.getStatus()).isEqualTo(ServiceRequestStatusRest.COMPLETED);
    }

    @Test
    void testNegativeWorkConfirmation_givenUnderReview_shouldLetOnlyConsultantCancelAndReopenRequest(final SoftAssertions softly) throws IOException {
        // given
        final var client = registeredUser().browser();
        final var contractor = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var request = createServiceRequest(client);
        final var offer = submitOffer(contractor, request.getId());
        post(client, ACCEPT_OFFER_PATH, request.getId(), offer.getId()).expectStatus().isOk();

        // when
        final var underReview = assignment(post(client, MY_REQUEST_WORK_PATH, workNotDoneBody.getContentAsByteArray(), request.getId()));
        final var creatorCancelError = Objects.requireNonNull(post(client, MY_REQUEST_CANCEL_PATH, cancelBody.getContentAsByteArray(), request.getId())
                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());
        final var cancelled = assignment(post(consultant, ADMIN_CANCEL_PATH, cancelBody.getContentAsByteArray(), underReview.getId()));
        final var reopenedRequest = serviceRequest(client, request.getId());
        final var cancelledOffer = Objects.requireNonNull(get(contractor, MY_OFFER_PATH, offer.getId())
                .expectStatus().isOk()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());
        final var contractorView = assignment(get(contractor, MY_ASSIGNMENT_PATH, underReview.getId()));
        final var contractorList = Objects.requireNonNull(get(contractor, MY_ASSIGNMENTS_PATH)
                .expectStatus().isOk()
                .expectBody(AssignmentListRest.class)
                .returnResult()
                .getResponseBody()).getData();
        get(client, MY_REQUEST_ASSIGNMENT_PATH, request.getId()).expectStatus().isNotFound();
        final var newOffer = submitOffer(contractor, request.getId());

        // then
        softly.assertThat(underReview.getStatus()).isEqualTo(AssignmentStatusRest.UNDER_REVIEW);
        softly.assertThat(creatorCancelError.getCode()).isEqualTo("ASSIGNMENT_STATE_CONFLICT");
        softly.assertThat(cancelled.getStatus()).isEqualTo(AssignmentStatusRest.CANCELLED);
        softly.assertThat(cancelled.getCancelReason()).isEqualTo("Senior zrezygnował z usługi.");
        softly.assertThat(cancelled.getClient()).isNotNull();
        softly.assertThat(reopenedRequest.getStatus())
                .isIn(ServiceRequestStatusRest.NEW, ServiceRequestStatusRest.PRICED);
        softly.assertThat(cancelledOffer.getStatus()).isEqualTo(OfferStatusRest.CANCELLED);
        softly.assertThat(contractorView.getClient()).isNull();
        softly.assertThat(contractorView.getVisitCode()).isNull();
        softly.assertThat(contractorList)
                .filteredOn(a -> a.getId().equals(underReview.getId()))
                .singleElement()
                .satisfies(listed -> softly.assertThat(listed.getClient()).isNull());
        softly.assertThat(newOffer.getStatus()).isEqualTo(OfferStatusRest.SUBMITTED);
    }

    private ServiceRequestRest createServiceRequest(final Browser browser) throws IOException {
        return Objects.requireNonNull(post(browser, CREATE_REQUEST_PATH, validServiceRequestBody.getContentAsByteArray())
                .expectStatus().isCreated()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());
    }

    private OfferRest submitOffer(final Browser browser, final long serviceRequestId) throws IOException {
        return Objects.requireNonNull(post(browser, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), serviceRequestId)
                .expectStatus().isCreated()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());
    }

    private ServiceRequestRest serviceRequest(final Browser browser, final long serviceRequestId) {
        return Objects.requireNonNull(get(browser, MY_REQUEST_PATH, serviceRequestId)
                .expectStatus().isOk()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());
    }

    private static AssignmentRest assignment(final RestTestClient.ResponseSpec response) {
        return Objects.requireNonNull(response
                .expectStatus().isOk()
                .expectBody(AssignmentRest.class)
                .returnResult()
                .getResponseBody());
    }
}
