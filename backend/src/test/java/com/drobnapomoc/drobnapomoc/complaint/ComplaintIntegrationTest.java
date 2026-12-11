package com.drobnapomoc.drobnapomoc.complaint;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.AdminComplaintsApi;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.ComplaintsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorComplaintsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.OffersApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintDecisionRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintListRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestStatusRest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.client.RestTestClient;

import java.io.IOException;
import java.util.List;
import java.util.Objects;

class ComplaintIntegrationTest extends BaseIntegrationTest {

    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String MY_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_GET_MY_SERVICE_REQUEST;
    private static final String SUBMIT_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;
    private static final String ACCEPT_OFFER_PATH = BASE_PATH + OffersApi.PATH_ACCEPT_OFFER;
    private static final String MY_REQUEST_ASSIGNMENT_PATH =
            BASE_PATH + AssignmentsApi.PATH_GET_MY_SERVICE_REQUEST_ASSIGNMENT;
    private static final String MY_REQUEST_WORK_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_WORK_ON_MY_SERVICE_REQUEST;
    private static final String MY_REQUEST_QUALITY_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_QUALITY_ON_MY_SERVICE_REQUEST;
    private static final String ADMIN_QUALITY_PATH = BASE_PATH + AdminAssignmentsApi.PATH_ADMIN_CONFIRM_QUALITY;
    private static final String MY_REQUEST_COMPLAINT_PATH = BASE_PATH + ComplaintsApi.PATH_GET_MY_SERVICE_REQUEST_COMPLAINT;
    private static final String MY_ASSIGNMENT_COMPLAINT_PATH =
            BASE_PATH + ContractorComplaintsApi.PATH_GET_MY_ASSIGNMENT_COMPLAINT;
    private static final String ADMIN_LIST_PATH = BASE_PATH + AdminComplaintsApi.PATH_LIST_ALL_COMPLAINTS;
    private static final String ADMIN_GET_PATH = BASE_PATH + AdminComplaintsApi.PATH_GET_COMPLAINT;
    private static final String ADMIN_START_REVIEW_PATH = BASE_PATH + AdminComplaintsApi.PATH_START_COMPLAINT_REVIEW;
    private static final String ADMIN_CLOSE_PATH = BASE_PATH + AdminComplaintsApi.PATH_CLOSE_COMPLAINT;

    private static final String SEED_PHRASE = "Zielony-Rower-42";
    private static final String CONTRACTOR_ONE_EMAIL = "seed.contractor1@example.com";
    private static final String CONSULTANT_EMAIL = "seed.consultant@example.com";
    private static final String ADMIN_EMAIL = "seed.admin@example.com";

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validServiceRequestBody;

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validOfferBody;

    @Value("classpath:json/assignment/work-confirmation/done.json")
    private Resource workDoneBody;

    @Value("classpath:json/assignment/quality-confirmation/not-ok.json")
    private Resource qualityNotOkBody;

    @Value("classpath:json/assignment/quality-confirmation/not-ok-missing-description.json")
    private Resource qualityNotOkMissingDescriptionBody;

    @Value("classpath:json/complaint/close/upheld.json")
    private Resource closeUpheldBody;

    @Value("classpath:json/complaint/close/rejected.json")
    private Resource closeRejectedBody;

    @Value("classpath:json/complaint/close/blank-note.json")
    private Resource closeBlankNoteBody;

    @Test
    void testNegativeQualityConfirmation_givenReviewAndCloseFlow_shouldOpenReviewAndCloseComplaint(final SoftAssertions softly) throws IOException {
        // given
        final var client = registeredUser().browser();
        final var contractor = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var admin = loggedInAs(ADMIN_EMAIL, SEED_PHRASE);
        final var workConfirmed = prepareWorkConfirmedAssignment(client, contractor);

        // when
        final var missingDescriptionError = error(post(
                client, MY_REQUEST_QUALITY_PATH, qualityNotOkMissingDescriptionBody.getContentAsByteArray(),
                workConfirmed.getServiceRequestId()), HttpStatus.UNPROCESSABLE_CONTENT);
        get(client, MY_REQUEST_COMPLAINT_PATH, workConfirmed.getServiceRequestId()).expectStatus().isNotFound();

        final var disputed = assignment(post(
                client, MY_REQUEST_QUALITY_PATH, qualityNotOkBody.getContentAsByteArray(),
                workConfirmed.getServiceRequestId()));
        final var forClient = complaint(get(client, MY_REQUEST_COMPLAINT_PATH, workConfirmed.getServiceRequestId()));
        final var forContractor = complaint(get(contractor, MY_ASSIGNMENT_COMPLAINT_PATH, disputed.getId()));
        final var forConsultant = complaint(get(consultant, ADMIN_GET_PATH, forClient.getId()));

        final var inReview = complaint(post(consultant, ADMIN_START_REVIEW_PATH, forClient.getId()));
        final var duplicateStartError = error(post(consultant, ADMIN_START_REVIEW_PATH, forClient.getId()), HttpStatus.CONFLICT);

        final var blankNoteError = error(post(
                admin, ADMIN_CLOSE_PATH, closeBlankNoteBody.getContentAsByteArray(), forClient.getId()),
                HttpStatus.UNPROCESSABLE_CONTENT);
        final var closed = complaint(post(
                admin, ADMIN_CLOSE_PATH, closeUpheldBody.getContentAsByteArray(), forClient.getId()));
        final var duplicateCloseError = error(post(
                consultant, ADMIN_CLOSE_PATH, closeRejectedBody.getContentAsByteArray(), forClient.getId()),
                HttpStatus.CONFLICT);

        final var clientAfterClose = complaint(get(client, MY_REQUEST_COMPLAINT_PATH, workConfirmed.getServiceRequestId()));
        final var contractorAfterClose = complaint(get(contractor, MY_ASSIGNMENT_COMPLAINT_PATH, disputed.getId()));
        final var finalRequest = serviceRequest(client, workConfirmed.getServiceRequestId());
        final var finalAssignment = assignment(get(client, MY_REQUEST_ASSIGNMENT_PATH, workConfirmed.getServiceRequestId()));

        // then
        softly.assertThat(missingDescriptionError.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(missingDescriptionError.getErrors())
                .extracting(FieldErrorRest::getField)
                .containsExactly("complaintDescription");
        softly.assertThat(disputed.getStatus()).isEqualTo(AssignmentStatusRest.DISPUTED);
        softly.assertThat(forClient.getAssignmentId()).isEqualTo(disputed.getId());
        softly.assertThat(forClient.getServiceRequestId()).isEqualTo(workConfirmed.getServiceRequestId());
        softly.assertThat(forClient.getStatus()).isEqualTo(ComplaintStatusRest.OPEN);
        softly.assertThat(forClient.getDescription())
                .isEqualTo("Kran nadal kapie po wymianie uszczelki, pod zlewem zbiera się woda.");
        softly.assertThat(forClient.getOpenedBy()).isNotNull();
        softly.assertThat(forClient.getHandledBy()).isNull();
        softly.assertThat(forContractor).isEqualTo(forClient);
        softly.assertThat(forConsultant).isEqualTo(forClient);
        softly.assertThat(inReview.getStatus()).isEqualTo(ComplaintStatusRest.IN_REVIEW);
        softly.assertThat(inReview.getHandledBy()).isNotNull();
        softly.assertThat(duplicateStartError.getCode()).isEqualTo("COMPLAINT_STATE_CONFLICT");
        softly.assertThat(blankNoteError.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(blankNoteError.getErrors())
                .extracting(FieldErrorRest::getField)
                .containsExactly("decisionNote");
        softly.assertThat(closed.getStatus()).isEqualTo(ComplaintStatusRest.CLOSED);
        softly.assertThat(closed.getDecision()).isEqualTo(ComplaintDecisionRest.UPHELD);
        softly.assertThat(closed.getDecisionNote())
                .isEqualTo("Po rozmowie z obiema stronami i analizie zdjęć potwierdzono nieszczelność połączenia; reklamacja uznana.");
        softly.assertThat(closed.getHandledBy()).isNotNull().isNotEqualTo(inReview.getHandledBy());
        softly.assertThat(closed.getClosedAt()).isNotNull();
        softly.assertThat(duplicateCloseError.getCode()).isEqualTo("COMPLAINT_STATE_CONFLICT");
        softly.assertThat(clientAfterClose).isEqualTo(closed);
        softly.assertThat(contractorAfterClose).isEqualTo(closed);
        softly.assertThat(finalRequest.getStatus()).isEqualTo(ServiceRequestStatusRest.RESOLVED);
        softly.assertThat(finalAssignment.getStatus()).isEqualTo(AssignmentStatusRest.RESOLVED);
        softly.assertThat(finalAssignment.getQualityOk()).isFalse();
    }

    @Test
    void testAdminQualityRejectionAndDirectClose_givenTwoComplaints_shouldFilterAndOrderNewestFirst(final SoftAssertions softly) throws IOException {
        // given
        final var firstClient = registeredUser().browser();
        final var secondClient = registeredUser().browser();
        final var contractor = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var firstAssignment = prepareWorkConfirmedAssignment(firstClient, contractor);
        final var secondAssignment = prepareWorkConfirmedAssignment(secondClient, contractor);

        // when
        post(firstClient, MY_REQUEST_QUALITY_PATH, qualityNotOkBody.getContentAsByteArray(),
                firstAssignment.getServiceRequestId()).expectStatus().isOk();
        final var olderComplaint = complaint(get(firstClient, MY_REQUEST_COMPLAINT_PATH,
                firstAssignment.getServiceRequestId()));

        post(consultant, ADMIN_QUALITY_PATH, qualityNotOkBody.getContentAsByteArray(),
                secondAssignment.getId()).expectStatus().isOk();
        final var newerComplaint = complaint(get(secondClient, MY_REQUEST_COMPLAINT_PATH,
                secondAssignment.getServiceRequestId()));

        final var closedOlder = complaint(post(
                consultant, ADMIN_CLOSE_PATH, closeRejectedBody.getContentAsByteArray(), olderComplaint.getId()));
        final var firstRequestAfterClose = serviceRequest(firstClient, firstAssignment.getServiceRequestId());
        final var firstAssignmentAfterClose = assignment(get(
                firstClient, MY_REQUEST_ASSIGNMENT_PATH, firstAssignment.getServiceRequestId()));
        final var firstComplaintAfterClose = complaint(get(
                firstClient, MY_REQUEST_COMPLAINT_PATH, firstAssignment.getServiceRequestId()));

        final var all = complaintList(get(consultant, ADMIN_LIST_PATH));
        final var openOnly = complaintList(get(consultant, ADMIN_LIST_PATH + "?status=OPEN"));
        final var closedOnly = complaintList(get(consultant, ADMIN_LIST_PATH + "?status=CLOSED"));

        // then
        softly.assertThat(closedOlder.getStatus()).isEqualTo(ComplaintStatusRest.CLOSED);
        softly.assertThat(closedOlder.getDecision()).isEqualTo(ComplaintDecisionRest.REJECTED);
        softly.assertThat(firstRequestAfterClose.getStatus()).isEqualTo(ServiceRequestStatusRest.COMPLETED);
        softly.assertThat(firstAssignmentAfterClose.getStatus()).isEqualTo(AssignmentStatusRest.COMPLETED);
        softly.assertThat(firstAssignmentAfterClose.getQualityOk()).isFalse();
        softly.assertThat(firstComplaintAfterClose).isEqualTo(closedOlder);
        softly.assertThat(all)
                .extracting(ComplaintRest::getId)
                .containsSubsequence(newerComplaint.getId(), olderComplaint.getId());
        softly.assertThat(openOnly)
                .extracting(ComplaintRest::getId)
                .contains(newerComplaint.getId())
                .doesNotContain(olderComplaint.getId());
        softly.assertThat(closedOnly)
                .extracting(ComplaintRest::getId)
                .contains(olderComplaint.getId())
                .doesNotContain(newerComplaint.getId());
    }

    private AssignmentRest prepareWorkConfirmedAssignment(final Browser client, final Browser contractor) throws IOException {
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
        post(client, ACCEPT_OFFER_PATH, request.getId(), offer.getId()).expectStatus().isOk();
        return assignment(post(client, MY_REQUEST_WORK_PATH, workDoneBody.getContentAsByteArray(), request.getId()));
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

    private static ComplaintRest complaint(final RestTestClient.ResponseSpec response) {
        return Objects.requireNonNull(response
                .expectStatus().isOk()
                .expectBody(ComplaintRest.class)
                .returnResult()
                .getResponseBody());
    }

    private static List<ComplaintRest> complaintList(final RestTestClient.ResponseSpec response) {
        return Objects.requireNonNull(response
                .expectStatus().isOk()
                .expectBody(ComplaintListRest.class)
                .returnResult()
                .getResponseBody()).getData();
    }

    private static ErrorResponseRest error(final RestTestClient.ResponseSpec response, final HttpStatus expectedStatus) {
        return Objects.requireNonNull(response
                .expectStatus().isEqualTo(expectedStatus)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());
    }
}
