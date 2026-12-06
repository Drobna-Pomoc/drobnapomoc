package com.drobnapomoc.drobnapomoc.consent;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AdminConsentsApi;
import com.drobnapomoc.drobnapomoc.api.AuthenticationApi;
import com.drobnapomoc.drobnapomoc.api.CaregiversApi;
import com.drobnapomoc.drobnapomoc.api.ClientCaregiversApi;
import com.drobnapomoc.drobnapomoc.api.ConsentsApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentListRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentPolicyRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentSourceRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentTypeRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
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

class ConsentIntegrationTest extends BaseIntegrationTest {

    private static final String POLICY_PATH = BASE_PATH + ConsentsApi.PATH_GET_CONSENT_POLICY;
    private static final String MY_CONSENTS_PATH = BASE_PATH + ConsentsApi.PATH_LIST_MY_CONSENTS;
    private static final String ADMIN_CONSENTS_PATH = BASE_PATH + AdminConsentsApi.PATH_LIST_ALL_CONSENTS;
    private static final String REGISTER_PATH = BASE_PATH + AuthenticationApi.PATH_REGISTER;
    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String MY_CLIENTS_PATH = BASE_PATH + CaregiversApi.PATH_LIST_MY_CLIENTS;
    private static final String ACCEPT_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_ACCEPT_CAREGIVER_LINK;
    private static final String REVOKE_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_REVOKE_MY_CAREGIVER;

    private static final String CONSULTANT_EMAIL = "seed.consultant@example.com";
    private static final String SEED_PHRASE = "Zielony-Rower-42";

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validServiceRequestBody;

    @Test
    void testGetConsentPolicy_givenAnonymousVisitor_shouldReturnConfiguredPolicy(final SoftAssertions softly) {
        // when
        final var policy = body(restTestClient.get().uri(POLICY_PATH).exchange(), HttpStatus.OK, ConsentPolicyRest.class);

        // then
        softly.assertThat(policy.getPolicyVersion()).isEqualTo("1.0");
        softly.assertThat(policy.getEffectiveFrom()).isNotNull();
        softly.assertThat(policy.getDataProcessingClause()).isNotBlank();
        softly.assertThat(policy.getCaregiverRepresentationClause()).isNotBlank();
    }

    @Test
    void testConsentLifecycle_givenRegistrationServiceRequestAndCaregiverFlows_shouldRecordListWithdrawAndAudit(
            final SoftAssertions softly
    ) throws IOException {
        // 1. Registration with dataProcessingConsent=false is rejected with 422
        final var registerRejectedJson = """
                {
                  "email": "%s",
                  "password": "%s",
                  "firstName": "Anna",
                  "lastName": "Kowalska",
                  "phone": "+48607111000",
                  "dataProcessingConsent": false
                }
                """.formatted(uniqueEmail("rejected"), SEED_PHRASE).getBytes(StandardCharsets.UTF_8);
        final var registerRejected = body(
                post(anonymousBrowser(), REGISTER_PATH, registerRejectedJson),
                HttpStatus.UNPROCESSABLE_CONTENT, ErrorResponseRest.class);
        softly.assertThat(registerRejected.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(registerRejected.getErrors())
                .anySatisfy(err -> softly.assertThat(err.getField()).isEqualTo("dataProcessingConsent"));

        // 2. Registration with dataProcessingConsent=true records ACCOUNT_REGISTRATION consent
        final var caregiver = registeredUser(uniqueEmail("caregiver"), "+48607111222");
        final var seniorPhone = "+48607222333";
        final var senior = registeredUser(uniqueEmail("senior"), seniorPhone);

        final var afterRegister = body(get(caregiver.browser(), MY_CONSENTS_PATH), HttpStatus.OK, ConsentListRest.class);
        softly.assertThat(afterRegister.getData()).hasSize(1);
        softly.assertThat(afterRegister.getData().getFirst().getType()).isEqualTo(ConsentTypeRest.DATA_PROCESSING);
        softly.assertThat(afterRegister.getData().getFirst().getSource())
                .isEqualTo(ConsentSourceRest.ACCOUNT_REGISTRATION);
        softly.assertThat(afterRegister.getData().getFirst().getPolicyVersion()).isEqualTo("1.0");

        // 3. Service request with dataProcessingConsent=false is rejected with 422
        final var requestWithoutConsent = validServiceRequestBody.getContentAsString(StandardCharsets.UTF_8)
                .replace("\"dataProcessingConsent\": true", "\"dataProcessingConsent\": false")
                .getBytes(StandardCharsets.UTF_8);
        final var requestRejected = body(
                post(caregiver.browser(), CREATE_REQUEST_PATH, requestWithoutConsent),
                HttpStatus.UNPROCESSABLE_CONTENT, ErrorResponseRest.class);
        softly.assertThat(requestRejected.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(requestRejected.getErrors())
                .anySatisfy(err -> softly.assertThat(err.getField()).isEqualTo("dataProcessingConsent"));

        // 4. Service request with dataProcessingConsent=true records WEB_FORM DATA_PROCESSING consent
        final var createdRequest = body(
                post(caregiver.browser(), CREATE_REQUEST_PATH, validServiceRequestBody.getContentAsByteArray()),
                HttpStatus.CREATED, ServiceRequestRest.class);
        final var afterRequest = body(get(caregiver.browser(), MY_CONSENTS_PATH), HttpStatus.OK, ConsentListRest.class);
        softly.assertThat(afterRequest.getData()).hasSize(2);
        softly.assertThat(afterRequest.getData().getFirst().getSource()).isEqualTo(ConsentSourceRest.WEB_FORM);
        softly.assertThat(afterRequest.getData().getFirst().getClientId()).isEqualTo(createdRequest.getClientId());

        // 5. Caregiver link accept records CAREGIVER_REPRESENTATION consent; revoke withdraws it
        final var pendingLink = body(
                post(caregiver.browser(), MY_CLIENTS_PATH, requestLinkJson(seniorPhone)),
                HttpStatus.CREATED, CaregiverClientLinkRest.class);
        body(post(senior.browser(), ACCEPT_CAREGIVER_PATH, pendingLink.getId()),
                HttpStatus.OK, ClientCaregiverLinkRest.class);

        final var seniorCaregiverConsentsBeforeRevoke = body(
                get(senior.browser(), MY_CONSENTS_PATH + "?type=CAREGIVER_REPRESENTATION"),
                HttpStatus.OK, ConsentListRest.class);
        softly.assertThat(seniorCaregiverConsentsBeforeRevoke.getData()).hasSize(1);
        final var caregiverConsentBefore = seniorCaregiverConsentsBeforeRevoke.getData().getFirst();
        softly.assertThat(caregiverConsentBefore.getWithdrawnAt()).isNull();
        softly.assertThat(caregiverConsentBefore.getClientId()).isEqualTo(pendingLink.getClientId());

        body(delete(senior.browser(), REVOKE_CAREGIVER_PATH, pendingLink.getId()),
                HttpStatus.OK, ClientCaregiverLinkRest.class);

        final var seniorCaregiverConsentsAfterRevoke = body(
                get(senior.browser(), MY_CONSENTS_PATH + "?type=CAREGIVER_REPRESENTATION"),
                HttpStatus.OK, ConsentListRest.class);
        softly.assertThat(seniorCaregiverConsentsAfterRevoke.getData()).hasSize(1);
        softly.assertThat(seniorCaregiverConsentsAfterRevoke.getData().getFirst().getId())
                .isEqualTo(caregiverConsentBefore.getId());
        softly.assertThat(seniorCaregiverConsentsAfterRevoke.getData().getFirst().getWithdrawnAt()).isNotNull();

        // 6. Consultant audits consents via GET /v1/admin/consents
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var audited = body(
                get(consultant, ADMIN_CONSENTS_PATH + "?accountId={accountId}&type=DATA_PROCESSING&source=ACCOUNT_REGISTRATION",
                        caregiver.id()),
                HttpStatus.OK, ConsentListRest.class);
        softly.assertThat(audited.getData()).hasSize(1);
        softly.assertThat(audited.getData().getFirst())
                .extracting(ConsentRest::getAccountId, ConsentRest::getType, ConsentRest::getSource)
                .containsExactly(caregiver.id(), ConsentTypeRest.DATA_PROCESSING, ConsentSourceRest.ACCOUNT_REGISTRATION);
        softly.assertThat(audited.getPage()).isNotNull();
        softly.assertThat(Objects.requireNonNull(audited.getPage()).getTotalElements()).isEqualTo(1L);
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

    private static String uniqueEmail(final String prefix) {
        return prefix + "." + UUID.randomUUID() + "@example.com";
    }

    private static <T> T body(final RestTestClient.ResponseSpec response, final HttpStatus status, final Class<T> type) {
        return Objects.requireNonNull(
                response.expectStatus().isEqualTo(status).expectBody(type).returnResult().getResponseBody());
    }
}
