package com.drobnapomoc.drobnapomoc.notification;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AssignmentLinksApi;
import com.drobnapomoc.drobnapomoc.api.CaregiverLinksApi;
import com.drobnapomoc.drobnapomoc.api.CaregiversApi;
import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.LinksApi;
import com.drobnapomoc.drobnapomoc.api.OfferLinksApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestLinksApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.DecisionChannelRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkAssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkCaregiverInvitationRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferListRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkOfferRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkPurposeRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.client.RestTestClient;

import java.io.IOException;
import java.util.List;
import java.util.Objects;

class NotificationIntegrationTest extends BaseIntegrationTest {

    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String SUBMIT_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;
    private static final String FINISH_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_FINISH_MY_ASSIGNMENT;
    private static final String LINK_PATH = BASE_PATH + LinksApi.PATH_GET_LINK;
    private static final String LINK_REQUEST_PATH = BASE_PATH + ServiceRequestLinksApi.PATH_GET_LINK_SERVICE_REQUEST;
    private static final String LINK_OFFERS_PATH = BASE_PATH + OfferLinksApi.PATH_LIST_LINK_OFFERS;
    private static final String LINK_ACCEPT_PATH = BASE_PATH + OfferLinksApi.PATH_ACCEPT_LINK_OFFER;
    private static final String LINK_ASSIGNMENT_PATH = BASE_PATH + AssignmentLinksApi.PATH_GET_LINK_ASSIGNMENT;
    private static final String LINK_WORK_PATH = BASE_PATH + AssignmentLinksApi.PATH_CONFIRM_WORK_THROUGH_LINK;
    private static final String CAREGIVER_CLIENTS_PATH = BASE_PATH + CaregiversApi.PATH_REQUEST_CAREGIVER_LINK;
    private static final String LINK_CAREGIVER_PATH = BASE_PATH + CaregiverLinksApi.PATH_GET_LINK_CAREGIVER_INVITATION;
    private static final String LINK_CAREGIVER_ACCEPT_PATH =
            BASE_PATH + CaregiverLinksApi.PATH_ACCEPT_CAREGIVER_LINK_THROUGH_LINK;

    private static final String SEED_PHRASE = "Zielony-Rower-42";
    private static final String CONTRACTOR_ONE_EMAIL = "seed.contractor1@example.com";
    private static final String CONTRACTOR_TWO_EMAIL = "seed.contractor2@example.com";
    private static final String CAREGIVER_PHONE = "+48123456789";
    private static final String CLIENT_PHONE = "+48600123456";

    @Autowired
    private JdbcClient jdbcClient;

    @Value("classpath:json/servicerequest/create-service-request/caregiver.json")
    private Resource caregiverRequestBody;

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validOfferBody;

    @Value("classpath:json/assignment/work-confirmation/done.json")
    private Resource workDoneBody;

    @Value("classpath:json/caregiver/request-link/valid.json")
    private Resource requestCaregiverLinkBody;

    @Test
    void testRequestLifecycle_givenCaregiverWithoutAccountActions_shouldSendLinksAndAcceptDecisionsThroughThem(
            final SoftAssertions softly
    ) throws IOException {
        // given
        final var caregiver = registeredUser().browser();
        final var contractorOne = loggedInAs(CONTRACTOR_ONE_EMAIL, SEED_PHRASE);
        final var contractorTwo = loggedInAs(CONTRACTOR_TWO_EMAIL, SEED_PHRASE);
        final var senior = anonymousBrowser();
        final var request = createServiceRequest(caregiver);

        // when
        final var tracking = singleSms(request.getId(), "TRACKING_LINK");
        final var trackingLink = body(get(senior, LINK_PATH, token(tracking.body())), LinkRest.class);
        final var trackedRequest = body(get(senior, LINK_REQUEST_PATH, token(tracking.body())), LinkServiceRequestRest.class);

        final var firstOffer = submitOffer(contractorOne, request.getId());
        submitOffer(contractorTwo, request.getId());
        final var offersSms = singleSms(request.getId(), "OFFERS_LINK");
        final var offersToken = token(offersSms.body());
        final var offers = body(get(senior, LINK_OFFERS_PATH, offersToken), LinkOfferListRest.class).getData();
        final var accepted = body(post(senior, LINK_ACCEPT_PATH, offersToken, firstOffer.getId()), LinkOfferRest.class);
        final var reusedOffersLink = error(post(senior, LINK_ACCEPT_PATH, offersToken, firstOffer.getId()), HttpStatus.GONE);
        final var visitCodeSms = singleSms(request.getId(), "VISIT_CODE");

        final var assignmentId = jdbcClient.sql("SELECT id FROM assignment WHERE request_id = :id")
                .param("id", request.getId()).query(Long.class).single();
        post(contractorOne, FINISH_PATH, assignmentId).expectStatus().isOk();
        final var workSms = singleSms(request.getId(), "WORK_CONFIRMATION_LINK");
        final var workToken = token(workSms.body());
        final var beforeP1 = body(get(senior, LINK_ASSIGNMENT_PATH, workToken), LinkAssignmentRest.class);
        final var confirmed = body(post(senior, LINK_WORK_PATH, workDoneBody.getContentAsByteArray(), workToken),
                LinkAssignmentRest.class);
        final var reusedWorkLink = error(post(senior, LINK_WORK_PATH, workDoneBody.getContentAsByteArray(), workToken),
                HttpStatus.GONE);
        final var qualitySms = singleSms(request.getId(), "QUALITY_CONFIRMATION_LINK");
        final var workDoneVia = jdbcClient.sql("SELECT work_done_via FROM assignment WHERE id = :id")
                .param("id", assignmentId).query(String.class).single();

        // then
        softly.assertThat(tracking.phone()).isEqualTo(CAREGIVER_PHONE);
        softly.assertThat(tracking.status()).isEqualTo("SENT");
        softly.assertThat(trackingLink.getPurpose()).isEqualTo(LinkPurposeRest.TRACK_REQUEST);
        softly.assertThat(trackedRequest.getId()).isEqualTo(request.getId());
        softly.assertThat(offersSms.phone()).isEqualTo(CAREGIVER_PHONE);
        softly.assertThat(offers).hasSize(2);
        softly.assertThat(accepted.getStatus()).isEqualTo(OfferStatusRest.ACCEPTED);
        softly.assertThat(reusedOffersLink.getCode()).isEqualTo("LINK_EXPIRED");
        softly.assertThat(visitCodeSms.phone()).isEqualTo(CLIENT_PHONE);
        softly.assertThat(visitCodeSms.body()).contains("Kod wizyty: ").contains("Czeslaw");
        softly.assertThat(workSms.phone()).isEqualTo(CAREGIVER_PHONE);
        softly.assertThat(beforeP1.getFinishedAt()).isNotNull();
        softly.assertThat(confirmed.getStatus()).isEqualTo(AssignmentStatusRest.WORK_CONFIRMED);
        softly.assertThat(workDoneVia).isEqualTo(DecisionChannelRest.LINK.getValue());
        softly.assertThat(reusedWorkLink.getCode()).isEqualTo("LINK_EXPIRED");
        softly.assertThat(qualitySms.status()).isEqualTo("SENT");
    }

    @Test
    void testCaregiverInvitationSmsLink_givenSeniorWithoutAccount_shouldSendLinkAcceptAndExpireOnReuse(
            final SoftAssertions softly
    ) throws IOException {
        // given
        final var caregiver = registeredUser().browser();
        final var senior = anonymousBrowser();

        // when
        final var createdLink = body(
                post(caregiver, CAREGIVER_CLIENTS_PATH, requestCaregiverLinkBody.getContentAsByteArray())
                        .expectStatus().isCreated(),
                CaregiverClientLinkRest.class);
        final var sms = singleCaregiverSms(createdLink.getId());
        final var token = token(sms.body());
        final var resolved = body(get(senior, LINK_PATH, token), LinkRest.class);
        final var invitation = body(get(senior, LINK_CAREGIVER_PATH, token), LinkCaregiverInvitationRest.class);
        final var accepted = body(post(senior, LINK_CAREGIVER_ACCEPT_PATH, token), LinkCaregiverInvitationRest.class);
        final var reused = error(post(senior, LINK_CAREGIVER_ACCEPT_PATH, token), HttpStatus.GONE);

        // then
        softly.assertThat(sms.phone()).isEqualTo("+48600987654");
        softly.assertThat(sms.status()).isEqualTo("SENT");
        softly.assertThat(sms.body()).contains("Anna Kowalska chce zostac Twoim opiekunem");
        softly.assertThat(resolved.getPurpose()).isEqualTo(LinkPurposeRest.CONFIRM_CAREGIVER);
        softly.assertThat(resolved.getCaregiverLinkId()).isEqualTo(createdLink.getId());
        softly.assertThat(resolved.getServiceRequestId()).isNull();
        softly.assertThat(invitation.getStatus()).isEqualTo(CaregiverLinkStatusRest.PENDING);
        softly.assertThat(invitation.getCaregiverFirstName()).isEqualTo("Anna");
        softly.assertThat(invitation.getCaregiverLastName()).isEqualTo("Kowalska");
        softly.assertThat(accepted.getStatus()).isEqualTo(CaregiverLinkStatusRest.ACTIVE);
        softly.assertThat(reused.getCode()).isEqualTo("LINK_EXPIRED");
    }

    private StoredSms singleCaregiverSms(final long caregiverLinkId) {
        final List<StoredSms> messages = jdbcClient.sql("""
                        SELECT phone, body, status FROM sms_message
                        WHERE caregiver_link_id = :caregiverLinkId AND kind = 'CAREGIVER_CONSENT_LINK'
                        """)
                .param("caregiverLinkId", caregiverLinkId)
                .query((rs, rowNum) -> new StoredSms(rs.getString("phone"), rs.getString("body"), rs.getString("status")))
                .list();
        if (messages.size() != 1) {
            throw new AssertionError("Expected one CAREGIVER_CONSENT_LINK message, got " + messages);
        }
        return messages.getFirst();
    }

    private ServiceRequestRest createServiceRequest(final Browser browser) throws IOException {
        return body(post(browser, CREATE_REQUEST_PATH, caregiverRequestBody.getContentAsByteArray())
                .expectStatus().isCreated(), ServiceRequestRest.class);
    }

    private OfferRest submitOffer(final Browser browser, final long serviceRequestId) throws IOException {
        return body(post(browser, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), serviceRequestId)
                .expectStatus().isCreated(), OfferRest.class);
    }

    private StoredSms singleSms(final long serviceRequestId, final String kind) {
        final List<StoredSms> messages = jdbcClient.sql("""
                        SELECT phone, body, status FROM sms_message
                        WHERE request_id = :requestId AND kind = CAST(:kind AS sms_kind)
                        """)
                .param("requestId", serviceRequestId)
                .param("kind", kind)
                .query((rs, rowNum) -> new StoredSms(rs.getString("phone"), rs.getString("body"), rs.getString("status")))
                .list();
        if (messages.size() != 1) {
            throw new AssertionError("Expected one " + kind + " message, got " + messages);
        }
        return messages.getFirst();
    }

    private static String token(final String body) {
        return body.substring(body.lastIndexOf("/l/") + "/l/".length());
    }

    private static <T> T body(final RestTestClient.ResponseSpec response, final Class<T> type) {
        return Objects.requireNonNull(response.expectStatus().is2xxSuccessful()
                .expectBody(type)
                .returnResult()
                .getResponseBody());
    }

    private static ErrorResponseRest error(final RestTestClient.ResponseSpec response, final HttpStatus status) {
        return Objects.requireNonNull(response.expectStatus().isEqualTo(status)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());
    }

    private record StoredSms(String phone, String body, String status) {
    }
}
