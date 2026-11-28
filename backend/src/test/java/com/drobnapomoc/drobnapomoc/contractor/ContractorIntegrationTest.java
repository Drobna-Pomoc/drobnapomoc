package com.drobnapomoc.drobnapomoc.contractor;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AdminContractorsApi;
import com.drobnapomoc.drobnapomoc.api.AuthenticationApi;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.ContractorsApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.model.AccountRoleRest;
import com.drobnapomoc.drobnapomoc.api.model.AdminContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorVerificationStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.CurrentUserRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;

import java.io.IOException;
import java.util.Objects;
import java.util.UUID;

class ContractorIntegrationTest extends BaseIntegrationTest {

    private static final String AUTH_ME_PATH = BASE_PATH + AuthenticationApi.PATH_GET_CURRENT_USER;
    private static final String APPLICATION_PATH = BASE_PATH + ContractorsApi.PATH_SUBMIT_CONTRACTOR_APPLICATION;
    private static final String CONTRACTOR_ME_PATH = BASE_PATH + ContractorsApi.PATH_GET_MY_CONTRACTOR_PROFILE;
    private static final String ADMIN_APPROVE_PATH = BASE_PATH + AdminContractorsApi.PATH_APPROVE_CONTRACTOR;
    private static final String ADMIN_REJECT_PATH = BASE_PATH + AdminContractorsApi.PATH_REJECT_CONTRACTOR;
    private static final String ADMIN_SUSPEND_PATH = BASE_PATH + AdminContractorsApi.PATH_SUSPEND_CONTRACTOR;
    private static final String CREATE_REQUEST_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String SUBMIT_OFFER_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;

    private static final String SEED_PHRASE = "Zielony-Rower-42";
    private static final String CONSULTANT_EMAIL = "seed.consultant@example.com";
    private static final String ADMIN_EMAIL = "seed.admin@example.com";

    @Value("classpath:json/contractor/application/valid.json")
    private Resource validApplicationBody;

    @Value("classpath:json/contractor/profile/valid.json")
    private Resource validProfileBody;

    @Value("classpath:json/contractor/reject/valid.json")
    private Resource validRejectBody;

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validServiceRequestBody;

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validOfferBody;

    @Test
    void testApplyApproveConfigureAndSubmitOffer_givenNewClient_shouldUnlockContractorCapabilities(final SoftAssertions softly) throws IOException {
        // given
        final var applicantEmail = UUID.randomUUID() + "@example.com";
        final var applicant = registeredUser(applicantEmail);
        final var client = registeredUser().browser();
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var openRequest = Objects.requireNonNull(post(client, CREATE_REQUEST_PATH, validServiceRequestBody.getContentAsByteArray())
                .expectStatus().isCreated()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());

        // when: apply and attempt profile update before approval (WS-01)
        final var applied = Objects.requireNonNull(post(applicant.browser(), APPLICATION_PATH, validApplicationBody.getContentAsByteArray())
                .expectStatus().isCreated()
                .expectBody(ContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var blockedUpdate = Objects.requireNonNull(put(applicant.browser(), CONTRACTOR_ME_PATH, validProfileBody.getContentAsByteArray())
                .expectStatus().isEqualTo(HttpStatus.FORBIDDEN)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());

        // when: consultant approves -> grants CONTRACTOR role -> user configures profile and submits offer
        final var approved = Objects.requireNonNull(post(consultant, ADMIN_APPROVE_PATH, applicant.id())
                .expectStatus().isOk()
                .expectBody(AdminContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var meAfterApproval = Objects.requireNonNull(get(applicant.browser(), AUTH_ME_PATH)
                .expectStatus().isOk()
                .expectBody(CurrentUserRest.class)
                .returnResult()
                .getResponseBody());
        final var configured = Objects.requireNonNull(put(applicant.browser(), CONTRACTOR_ME_PATH, validProfileBody.getContentAsByteArray())
                .expectStatus().isOk()
                .expectBody(ContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var contractorSession = loggedInAs(applicantEmail, SEED_PHRASE);
        final var submittedOffer = Objects.requireNonNull(post(contractorSession, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), openRequest.getId())
                .expectStatus().isCreated()
                .expectBody(OfferRest.class)
                .returnResult()
                .getResponseBody());

        // then
        softly.assertThat(applied.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.PENDING);
        softly.assertThat(blockedUpdate.getCode()).isEqualTo("CONTRACTOR_NOT_APPROVED");
        softly.assertThat(approved.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.APPROVED);
        softly.assertThat(meAfterApproval.getRoles()).contains(AccountRoleRest.CONTRACTOR);
        softly.assertThat(configured.getCategoryIds()).containsExactly(1L, 2L);
        softly.assertThat(configured.getDistrictIds()).containsExactly(1L, 2L);
        softly.assertThat(submittedOffer.getContractor().getId()).isEqualTo(applicant.id());
    }

    @Test
    void testRejectResubmitAndApprove_givenApplicant_shouldAllowReapplicationAfterRejection(final SoftAssertions softly) throws IOException {
        // given
        final var applicant = registeredUser();
        final var consultant = loggedInAs(CONSULTANT_EMAIL, SEED_PHRASE);
        final var admin = loggedInAs(ADMIN_EMAIL, SEED_PHRASE);
        post(applicant.browser(), APPLICATION_PATH, validApplicationBody.getContentAsByteArray())
                .expectStatus().isCreated();

        // when
        final var rejected = Objects.requireNonNull(post(consultant, ADMIN_REJECT_PATH, validRejectBody.getContentAsByteArray(), applicant.id())
                .expectStatus().isOk()
                .expectBody(AdminContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var seenByApplicant = Objects.requireNonNull(get(applicant.browser(), CONTRACTOR_ME_PATH)
                .expectStatus().isOk()
                .expectBody(ContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var resubmitted = Objects.requireNonNull(post(applicant.browser(), APPLICATION_PATH, validApplicationBody.getContentAsByteArray())
                .expectStatus().isCreated()
                .expectBody(ContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var approved = Objects.requireNonNull(post(admin, ADMIN_APPROVE_PATH, applicant.id())
                .expectStatus().isOk()
                .expectBody(AdminContractorProfileRest.class)
                .returnResult()
                .getResponseBody());

        // then
        softly.assertThat(rejected.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.REJECTED);
        softly.assertThat(seenByApplicant.getRejectionReason()).isEqualTo("Brak pełnych informacji o doświadczeniu i uprawnieniach.");
        softly.assertThat(resubmitted.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.PENDING);
        softly.assertThat(resubmitted.getRejectionReason()).isNull();
        softly.assertThat(approved.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.APPROVED);
    }

    @Test
    void testSuspendAndReinstate_givenApprovedContractor_shouldBlockThenRestoreProfileAndOffers(final SoftAssertions softly) throws IOException {
        // given
        final var contractorEmail = UUID.randomUUID() + "@example.com";
        final var contractor = registeredUser(contractorEmail);
        final var client = registeredUser().browser();
        final var admin = loggedInAs(ADMIN_EMAIL, SEED_PHRASE);
        final var openRequest = Objects.requireNonNull(post(client, CREATE_REQUEST_PATH, validServiceRequestBody.getContentAsByteArray())
                .expectStatus().isCreated()
                .expectBody(ServiceRequestRest.class)
                .returnResult()
                .getResponseBody());
        post(contractor.browser(), APPLICATION_PATH, validApplicationBody.getContentAsByteArray()).expectStatus().isCreated();
        post(admin, ADMIN_APPROVE_PATH, contractor.id()).expectStatus().isOk();
        final var contractorSession = loggedInAs(contractorEmail, SEED_PHRASE);

        // when: suspend blocks profile edit and submitting offers
        final var suspended = Objects.requireNonNull(post(admin, ADMIN_SUSPEND_PATH, contractor.id())
                .expectStatus().isOk()
                .expectBody(AdminContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var blockedProfileUpdate = Objects.requireNonNull(put(contractorSession, CONTRACTOR_ME_PATH, validProfileBody.getContentAsByteArray())
                .expectStatus().isEqualTo(HttpStatus.FORBIDDEN)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());
        final var blockedOffer = Objects.requireNonNull(post(contractorSession, SUBMIT_OFFER_PATH, validOfferBody.getContentAsByteArray(), openRequest.getId())
                .expectStatus().isEqualTo(HttpStatus.FORBIDDEN)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());

        // when: reinstate restores access
        final var reinstated = Objects.requireNonNull(post(admin, ADMIN_APPROVE_PATH, contractor.id())
                .expectStatus().isOk()
                .expectBody(AdminContractorProfileRest.class)
                .returnResult()
                .getResponseBody());
        final var restoredProfile = Objects.requireNonNull(put(contractorSession, CONTRACTOR_ME_PATH, validProfileBody.getContentAsByteArray())
                .expectStatus().isOk()
                .expectBody(ContractorProfileRest.class)
                .returnResult()
                .getResponseBody());

        // then
        softly.assertThat(suspended.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.SUSPENDED);
        softly.assertThat(blockedProfileUpdate.getCode()).isEqualTo("CONTRACTOR_NOT_APPROVED");
        softly.assertThat(blockedOffer.getCode()).isEqualTo("CONTRACTOR_NOT_APPROVED");
        softly.assertThat(reinstated.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.APPROVED);
        softly.assertThat(restoredProfile.getVerificationStatus()).isEqualTo(ContractorVerificationStatusRest.APPROVED);
    }
}
