package com.drobnapomoc.drobnapomoc.caregiver;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.CaregiversApi;
import com.drobnapomoc.drobnapomoc.api.ClientCaregiversApi;
import com.drobnapomoc.drobnapomoc.api.ComplaintsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.OffersApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkListRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkListRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.client.RestTestClient;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Objects;
import java.util.UUID;

class CaregiverIntegrationTest extends BaseIntegrationTest {

    private static final String MY_CLIENTS_PATH = BASE_PATH + CaregiversApi.PATH_LIST_MY_CLIENTS;
    private static final String MY_CLIENT_PATH = BASE_PATH + CaregiversApi.PATH_GET_MY_CLIENT;
    private static final String MY_CAREGIVERS_PATH = BASE_PATH + ClientCaregiversApi.PATH_LIST_MY_CAREGIVERS;
    private static final String ACCEPT_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_ACCEPT_CAREGIVER_LINK;
    private static final String REJECT_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_REJECT_CAREGIVER_LINK;
    private static final String REVOKE_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_REVOKE_MY_CAREGIVER;
    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String LIST_MY_REQUESTS_PATH = BASE_PATH + ServiceRequestsApi.PATH_LIST_MY_SERVICE_REQUESTS;
    private static final String GET_MY_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_GET_MY_SERVICE_REQUEST;
    private static final String SUBMIT_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;
    private static final String ACCEPT_OFFER_PATH = BASE_PATH + OffersApi.PATH_ACCEPT_OFFER;
    private static final String MY_ASSIGNMENT_PATH = BASE_PATH + AssignmentsApi.PATH_GET_MY_SERVICE_REQUEST_ASSIGNMENT;
    private static final String MY_WORK_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_WORK_ON_MY_SERVICE_REQUEST;
    private static final String MY_QUALITY_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_QUALITY_ON_MY_SERVICE_REQUEST;
    private static final String MY_COMPLAINT_PATH = BASE_PATH + ComplaintsApi.PATH_GET_MY_SERVICE_REQUEST_COMPLAINT;

    private static final String CONTRACTOR_EMAIL = "seed.contractor1@example.com";
    private static final String SEED_PHRASE = "Zielony-Rower-42";

    @Value("classpath:json/caregiver/update-client/valid.json")
    private Resource validUpdateClientBody;

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validInlineServiceRequestBody;

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validOfferBody;

    @Value("classpath:json/assignment/work-confirmation/done.json")
    private Resource workDoneBody;

    @Value("classpath:json/assignment/quality-confirmation/not-ok.json")
    private Resource qualityNotOkBody;

    @Test
    void testCaregiverLinkAndSharedAccess_givenFullLifecycle_shouldShareRequestOfferAssignmentAndComplaint(
            final SoftAssertions softly
    ) throws IOException {
        // given: newly registered caregiver and senior (both get CLIENT + CAREGIVER roles)
        final var caregiver = registeredUser(uniqueEmail("caregiver"), "+48601111222").browser();
        final var seniorPhone = "+48602222333";
        final var senior = registeredUser(uniqueEmail("senior"), seniorPhone).browser();
        final var contractor = loggedInAs(CONTRACTOR_EMAIL, SEED_PHRASE);

        // when: caregiver requests link -> PENDING
        final var pendingLink = body(
                post(caregiver, MY_CLIENTS_PATH, requestLinkJson(seniorPhone)),
                HttpStatus.CREATED, CaregiverClientLinkRest.class);

        // caregiver cannot create a request by clientId while link is PENDING
        final var pendingRequestError = body(
                post(caregiver, CREATE_REQUEST_PATH, createRequestByClientIdJson(pendingLink.getClientId())),
                HttpStatus.UNPROCESSABLE_CONTENT, ErrorResponseRest.class);

        // senior sees pending invitation and accepts -> ACTIVE
        final var seniorPendingList = body(
                get(senior, MY_CAREGIVERS_PATH), HttpStatus.OK, ClientCaregiverLinkListRest.class);
        final var acceptedLink = body(
                post(senior, ACCEPT_CAREGIVER_PATH, pendingLink.getId()),
                HttpStatus.OK, ClientCaregiverLinkRest.class);

        // caregiver updates linked senior's address
        final var updatedLink = body(
                put(caregiver, MY_CLIENT_PATH, validUpdateClientBody.getContentAsByteArray(), pendingLink.getId()),
                HttpStatus.OK, CaregiverClientLinkRest.class);

        // caregiver creates service request using clientId (without inline client)
        final var createdRequest = body(
                post(caregiver, CREATE_REQUEST_PATH, createRequestByClientIdJson(updatedLink.getClientId())),
                HttpStatus.CREATED, ServiceRequestRest.class);

        // both caregiver and senior see the request
        final var caregiverRequests = body(get(caregiver, LIST_MY_REQUESTS_PATH), HttpStatus.OK, ServiceRequestListRest.class);
        final var seniorRequests = body(get(senior, LIST_MY_REQUESTS_PATH), HttpStatus.OK, ServiceRequestListRest.class);
        final var seniorRequestDetail = body(
                get(senior, GET_MY_REQUEST_PATH, createdRequest.getId()), HttpStatus.OK, ServiceRequestRest.class);

        // contractor submits offer -> senior accepts -> caregiver inspects assignment -> senior confirms P1 -> caregiver disputes P2
        final var offer = body(
                post(contractor, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), createdRequest.getId()),
                HttpStatus.CREATED, OfferRest.class);
        post(senior, ACCEPT_OFFER_PATH, createdRequest.getId(), offer.getId()).expectStatus().isOk();
        final var caregiverAssignment = body(
                get(caregiver, MY_ASSIGNMENT_PATH, createdRequest.getId()), HttpStatus.OK, AssignmentRest.class);
        post(senior, MY_WORK_PATH, workDoneBody.getContentAsByteArray(), createdRequest.getId()).expectStatus().isOk();
        final var disputed = body(
                post(caregiver, MY_QUALITY_PATH, qualityNotOkBody.getContentAsByteArray(), createdRequest.getId()),
                HttpStatus.OK, AssignmentRest.class);
        final var seniorComplaint = body(
                get(senior, MY_COMPLAINT_PATH, createdRequest.getId()), HttpStatus.OK, ComplaintRest.class);
        final var caregiverComplaint = body(
                get(caregiver, MY_COMPLAINT_PATH, createdRequest.getId()), HttpStatus.OK, ComplaintRest.class);

        // then
        softly.assertThat(pendingLink.getStatus()).isEqualTo(CaregiverLinkStatusRest.PENDING);
        softly.assertThat(pendingRequestError.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(seniorPendingList.getData())
                .extracting(ClientCaregiverLinkRest::getId)
                .containsExactly(pendingLink.getId());
        softly.assertThat(acceptedLink.getStatus()).isEqualTo(CaregiverLinkStatusRest.ACTIVE);
        softly.assertThat(updatedLink.getClient().getHasAccount()).isTrue();
        softly.assertThat(updatedLink.getClient().getStreet()).isEqualTo("ul. Długa");
        softly.assertThat(createdRequest.getClientId()).isEqualTo(updatedLink.getClientId());
        softly.assertThat(createdRequest.getClient().getStreet()).isEqualTo("ul. Długa");
        softly.assertThat(caregiverRequests.getData())
                .extracting(ServiceRequestRest::getId)
                .contains(createdRequest.getId());
        softly.assertThat(seniorRequests.getData())
                .extracting(ServiceRequestRest::getId)
                .contains(createdRequest.getId());
        softly.assertThat(seniorRequestDetail.getId()).isEqualTo(createdRequest.getId());
        softly.assertThat(caregiverAssignment.getServiceRequestId()).isEqualTo(createdRequest.getId());
        softly.assertThat(disputed.getStatus()).isEqualTo(AssignmentStatusRest.DISPUTED);
        softly.assertThat(seniorComplaint.getStatus()).isEqualTo(ComplaintStatusRest.OPEN);
        softly.assertThat(caregiverComplaint).isEqualTo(seniorComplaint);
    }

    @Test
    void testOneOffRequestRejectReinviteAndRevoke_givenSeniorRevokes_shouldRemoveCaregiverAccessToSeniorRequests(
            final SoftAssertions softly
    ) throws IOException {
        // given
        final var caregiver = registeredUser(uniqueEmail("caregiver2"), "+48603333444").browser();
        final var seniorPhone = "+48604444555";
        final var senior = registeredUser(uniqueEmail("senior2"), seniorPhone).browser();

        // when: one-off request with inline client still works without linking
        final var oneOffRequest = body(
                post(caregiver, CREATE_REQUEST_PATH, validInlineServiceRequestBody.getContentAsByteArray()),
                HttpStatus.CREATED, ServiceRequestRest.class);

        // caregiver invites -> senior rejects -> caregiver can re-invite -> senior accepts
        final var firstInvite = body(
                post(caregiver, MY_CLIENTS_PATH, requestLinkJson(seniorPhone)),
                HttpStatus.CREATED, CaregiverClientLinkRest.class);
        final var rejected = body(
                post(senior, REJECT_CAREGIVER_PATH, firstInvite.getId()),
                HttpStatus.OK, ClientCaregiverLinkRest.class);
        final var secondInvite = body(
                post(caregiver, MY_CLIENTS_PATH, requestLinkJson(seniorPhone)),
                HttpStatus.CREATED, CaregiverClientLinkRest.class);
        final var accepted = body(
                post(senior, ACCEPT_CAREGIVER_PATH, secondInvite.getId()),
                HttpStatus.OK, ClientCaregiverLinkRest.class);

        // senior creates a request using their own clientId -> caregiver sees it while ACTIVE
        final var seniorRequest = body(
                post(senior, CREATE_REQUEST_PATH, createRequestByClientIdJson(accepted.getClientId())),
                HttpStatus.CREATED, ServiceRequestRest.class);
        get(caregiver, GET_MY_REQUEST_PATH, seniorRequest.getId()).expectStatus().isOk();

        // senior revokes caregiver link -> caregiver loses access to senior's request and cannot reuse clientId
        final var revoked = body(
                delete(senior, REVOKE_CAREGIVER_PATH, secondInvite.getId()),
                HttpStatus.OK, ClientCaregiverLinkRest.class);
        get(caregiver, GET_MY_REQUEST_PATH, seniorRequest.getId()).expectStatus().isNotFound();
        get(senior, GET_MY_REQUEST_PATH, seniorRequest.getId()).expectStatus().isOk();
        post(caregiver, CREATE_REQUEST_PATH, createRequestByClientIdJson(accepted.getClientId()))
                .expectStatus().isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        final var caregiverLinks = body(
                get(caregiver, MY_CLIENTS_PATH), HttpStatus.OK, CaregiverClientLinkListRest.class);

        // then
        softly.assertThat(oneOffRequest.getClientId()).isPositive();
        softly.assertThat(rejected.getStatus()).isEqualTo(CaregiverLinkStatusRest.REJECTED);
        softly.assertThat(accepted.getStatus()).isEqualTo(CaregiverLinkStatusRest.ACTIVE);
        softly.assertThat(revoked.getStatus()).isEqualTo(CaregiverLinkStatusRest.REVOKED);
        softly.assertThat(caregiverLinks.getData())
                .extracting(CaregiverClientLinkRest::getId)
                .containsExactly(secondInvite.getId(), firstInvite.getId());
    }

    private static String uniqueEmail(final String prefix) {
        return prefix + "." + UUID.randomUUID() + "@example.com";
    }

    private static byte[] requestLinkJson(final String seniorPhone) {
        return """
                {
                  "firstName": "Janina",
                  "lastName": "Nowak",
                  "phone": "%s",
                  "street": "ul. Lipowa",
                  "houseNumber": "12A",
                  "apartmentNumber": "5",
                  "postalCode": "20-001",
                  "districtId": 1
                }
                """.formatted(seniorPhone).getBytes(StandardCharsets.UTF_8);
    }

    private static byte[] createRequestByClientIdJson(final long clientId) {
        return """
                {
                  "clientId": %d,
                  "categoryId": 1,
                  "description": "Cieknie kran w kuchni, potrzebna szybka wymiana uszczelki.",
                  "dataProcessingConsent": true,
                  "notifyTarget": "CAREGIVER"
                }
                """.formatted(clientId).getBytes(StandardCharsets.UTF_8);
    }

    private static <T> T body(
            final RestTestClient.ResponseSpec response,
            final HttpStatus expectedStatus,
            final Class<T> type
    ) {
        return Objects.requireNonNull(response
                .expectStatus().isEqualTo(expectedStatus)
                .expectBody(type)
                .returnResult()
                .getResponseBody());
    }
}
