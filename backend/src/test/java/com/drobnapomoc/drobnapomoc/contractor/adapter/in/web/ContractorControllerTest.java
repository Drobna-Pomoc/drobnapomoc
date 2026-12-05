package com.drobnapomoc.drobnapomoc.contractor.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.AdminContractorsApi;
import com.drobnapomoc.drobnapomoc.api.AdminContractorsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorsApiController;
import com.drobnapomoc.drobnapomoc.api.model.AdminContractorProfileListRest;
import com.drobnapomoc.drobnapomoc.api.model.AdminContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.contractor.application.command.SubmitContractorApplicationCommand;
import com.drobnapomoc.drobnapomoc.contractor.application.command.UpdateContractorProfileCommand;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ApproveContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.GetContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.GetMyContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ListContractorProfilesUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.RejectContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.SubmitContractorApplicationUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.SuspendContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.UpdateMyContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorAccount;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorApplicationAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotApprovedException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotFoundException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorValidationException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.InvalidVerificationTransitionException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@WebMvcTest({
        ContractorsApiController.class,
        AdminContractorsApiController.class
})
@Import({
        ContractorsApiDelegateImpl.class,
        AdminContractorsApiDelegateImpl.class,
        ContractorWebMapperImpl.class,
        ContractorExceptionHandler.class
})
class ContractorControllerTest extends BaseControllerTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final String APPLICATION_PATH = BASE_PATH + ContractorsApi.PATH_SUBMIT_CONTRACTOR_APPLICATION;
    private static final String ME_PATH = BASE_PATH + ContractorsApi.PATH_GET_MY_CONTRACTOR_PROFILE;
    private static final String ADMIN_LIST_PATH = BASE_PATH + AdminContractorsApi.PATH_LIST_CONTRACTOR_PROFILES;
    private static final String ADMIN_BY_ID_PATH = BASE_PATH + AdminContractorsApi.PATH_GET_CONTRACTOR_PROFILE;
    private static final String ADMIN_APPROVE_PATH = BASE_PATH + AdminContractorsApi.PATH_APPROVE_CONTRACTOR;
    private static final String ADMIN_REJECT_PATH = BASE_PATH + AdminContractorsApi.PATH_REJECT_CONTRACTOR;
    private static final String ADMIN_SUSPEND_PATH = BASE_PATH + AdminContractorsApi.PATH_SUSPEND_CONTRACTOR;

    private static final long ACCOUNT_ID = 42L;
    private static final Instant SUBMITTED_AT = Instant.parse("2026-11-28T10:00:00Z");

    @Value("classpath:json/contractor/application/valid.json")
    private Resource validApplicationBody;

    @Value("classpath:json/contractor/profile/valid.json")
    private Resource validProfileBody;

    @Value("classpath:json/contractor/reject/valid.json")
    private Resource validRejectBody;

    @Value("classpath:json/contractor/reject/blank-reason.json")
    private Resource blankReasonBody;

    @MockitoBean
    private SubmitContractorApplicationUseCase submitApplicationUseCase;

    @MockitoBean
    private GetMyContractorProfileUseCase getMyProfileUseCase;

    @MockitoBean
    private UpdateMyContractorProfileUseCase updateMyProfileUseCase;

    @MockitoBean
    private ListContractorProfilesUseCase listUseCase;

    @MockitoBean
    private GetContractorProfileUseCase getUseCase;

    @MockitoBean
    private ApproveContractorUseCase approveUseCase;

    @MockitoBean
    private RejectContractorUseCase rejectUseCase;

    @MockitoBean
    private SuspendContractorUseCase suspendUseCase;

    private static ContractorProfile sampleProfile(
            final ContractorVerificationStatus status,
            final @Nullable String rejectionReason
    ) {
        return new ContractorProfile(
                ACCOUNT_ID,
                status,
                "Hydraulik",
                null,
                rejectionReason,
                status == ContractorVerificationStatus.PENDING ? null : 6L,
                status == ContractorVerificationStatus.PENDING ? null : SUBMITTED_AT,
                SUBMITTED_AT,
                Set.of(1L),
                Set.of(2L)
        );
    }

    private static AdminContractorProfile sampleAdminProfile(
            final ContractorVerificationStatus status,
            final @Nullable String rejectionReason
    ) {
        return new AdminContractorProfile(
                new ContractorAccount(ACCOUNT_ID, "czeslaw@example.com", "Czesław", "Fachowiec", "+48600000003"),
                sampleProfile(status, rejectionReason)
        );
    }

    @Test
    void testSubmitApplication_givenAuthenticatedClient_shouldReturnCreatedAndOmitNullFields(final SoftAssertions softly) throws IOException {
        // given
        given(submitApplicationUseCase.submitApplication(eq(USER_ID), any(SubmitContractorApplicationCommand.class)))
                .willReturn(sampleProfile(ContractorVerificationStatus.PENDING, null));

        // when
        final var result = postJson(APPLICATION_PATH, AccountRole.CLIENT, validApplicationBody);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CREATED);
        softly.assertThat(json(result)).doesNotContain(":null", "\"rejectionReason\"", "\"verifiedAt\"", "\"applicationNote\"");
        softly.assertThat(body(result, ContractorProfileRest.class).getAccountId()).isEqualTo(ACCOUNT_ID);
    }

    @Test
    void testSubmitApplication_givenExistingActiveApplication_shouldReturnConflict(final SoftAssertions softly) throws IOException {
        // given
        given(submitApplicationUseCase.submitApplication(eq(USER_ID), any(SubmitContractorApplicationCommand.class)))
                .willThrow(new ContractorApplicationAlreadyExistsException(ACCOUNT_ID));

        // when
        final var result = postJson(APPLICATION_PATH, AccountRole.CLIENT, validApplicationBody);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error(result).getCode()).isEqualTo("CONTRACTOR_APPLICATION_ALREADY_EXISTS");
    }

    @Test
    void testSubmitApplication_givenNoCsrf_shouldReturnForbidden() throws IOException {
        // when
        final var result = mockMvc.post()
                .uri(APPLICATION_PATH)
                .with(loggedInAs(AccountRole.CLIENT))
                .contentType(MediaType.APPLICATION_JSON)
                .content(validApplicationBody.getContentAsByteArray())
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testGetMyProfile_givenExistingProfile_shouldReturnOk(final SoftAssertions softly) throws IOException {
        // given
        given(getMyProfileUseCase.getMine(USER_ID)).willReturn(sampleProfile(ContractorVerificationStatus.APPROVED, null));

        // when
        final var result = getAs(ME_PATH, AccountRole.CLIENT);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, ContractorProfileRest.class).getAccountId()).isEqualTo(ACCOUNT_ID);
    }

    @Test
    void testGetMyProfile_givenMissingProfile_shouldReturnNotFound(final SoftAssertions softly) throws IOException {
        // given
        given(getMyProfileUseCase.getMine(USER_ID)).willThrow(new ContractorProfileNotFoundException(ACCOUNT_ID));

        // when
        final var result = getAs(ME_PATH, AccountRole.CLIENT);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(result).getCode()).isEqualTo("NOT_FOUND");
    }

    @Test
    void testUpdateMyProfile_givenApprovedContractor_shouldReturnUpdatedProfile(final SoftAssertions softly) throws IOException {
        // given
        given(updateMyProfileUseCase.updateMine(eq(USER_ID), any(UpdateContractorProfileCommand.class)))
                .willReturn(sampleProfile(ContractorVerificationStatus.APPROVED, null));

        // when
        final var result = putJson(ME_PATH, AccountRole.CONTRACTOR, validProfileBody);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, ContractorProfileRest.class).getCategoryIds()).containsExactly(1L);
    }

    @Test
    void testUpdateMyProfile_givenUnapprovedProfile_shouldReturnConflict(final SoftAssertions softly) throws IOException {
        // given
        given(updateMyProfileUseCase.updateMine(eq(USER_ID), any(UpdateContractorProfileCommand.class)))
                .willThrow(new ContractorProfileNotApprovedException(ACCOUNT_ID));

        // when
        final var result = putJson(ME_PATH, AccountRole.CLIENT, validProfileBody);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
        softly.assertThat(error(result).getCode()).isEqualTo("CONTRACTOR_NOT_APPROVED");
    }

    @Test
    void testUpdateMyProfile_givenDomainValidationError_shouldReturnFieldErrors(final SoftAssertions softly) throws IOException {
        // given
        given(updateMyProfileUseCase.updateMine(eq(USER_ID), any(UpdateContractorProfileCommand.class)))
                .willThrow(new ContractorValidationException(List.of(
                        new FieldViolation("categoryIds", "Wybrana kategoria nie istnieje lub jest nieaktywna.")
                )));

        // when
        final var result = putJson(ME_PATH, AccountRole.CONTRACTOR, validProfileBody);

        // then
        final var err = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(err.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(err.getErrors()).containsExactly(
                new FieldErrorRest("categoryIds", "Wybrana kategoria nie istnieje lub jest nieaktywna.")
        );
    }

    @Test
    void testAdminEndpoints_givenConsultantRole_shouldReturnExpectedResponses(final SoftAssertions softly) throws IOException {
        // given
        final var pending = sampleAdminProfile(ContractorVerificationStatus.PENDING, null);
        final var approved = sampleAdminProfile(ContractorVerificationStatus.APPROVED, null);
        final var rejected = sampleAdminProfile(ContractorVerificationStatus.REJECTED, "Powód");
        final var suspended = sampleAdminProfile(ContractorVerificationStatus.SUSPENDED, null);
        given(listUseCase.listAll(ContractorVerificationStatus.PENDING, FIRST_PAGE)).willReturn(Page.of(List.of(pending), FIRST_PAGE, 1));
        given(getUseCase.get(ACCOUNT_ID)).willReturn(pending);
        given(approveUseCase.approve(USER_ID, ACCOUNT_ID)).willReturn(approved);
        given(rejectUseCase.reject(eq(USER_ID), eq(ACCOUNT_ID), any())).willReturn(rejected);
        given(suspendUseCase.suspend(USER_ID, ACCOUNT_ID)).willReturn(suspended);

        // when
        final var listResult = mockMvc.get().uri(ADMIN_LIST_PATH).param("status", "PENDING").with(loggedInAs(AccountRole.CONSULTANT)).exchange();
        final var getResult = getAs(ADMIN_BY_ID_PATH, AccountRole.CONSULTANT, ACCOUNT_ID);
        final var approveResult = postAction(ADMIN_APPROVE_PATH, AccountRole.CONSULTANT, ACCOUNT_ID);
        final var rejectResult = mockMvc.post().uri(ADMIN_REJECT_PATH, ACCOUNT_ID)
                .with(loggedInAs(AccountRole.CONSULTANT)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(validRejectBody.getContentAsByteArray()).exchange();
        final var suspendResult = postAction(ADMIN_SUSPEND_PATH, AccountRole.ADMIN, ACCOUNT_ID);

        // then
        softly.assertThat(status(listResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(listResult, AdminContractorProfileListRest.class).getData()).hasSize(1);
        softly.assertThat(status(getResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(approveResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(rejectResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(suspendResult)).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testAdminEndpoints_givenClientRole_shouldReturnForbidden() {
        // when
        final var result = getAs(ADMIN_LIST_PATH, AccountRole.CLIENT);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testAdminReject_givenBlankReason_shouldReturnUnprocessableContent(final SoftAssertions softly) throws IOException {
        // when
        final var result = postJson(ADMIN_REJECT_PATH, AccountRole.CONSULTANT, blankReasonBody, ACCOUNT_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error(result).getCode()).isEqualTo("VALIDATION_FAILED");
    }

    @Test
    void testAdminApprove_givenInvalidTransition_shouldReturnConflict(final SoftAssertions softly) throws IOException {
        // given
        given(approveUseCase.approve(USER_ID, ACCOUNT_ID)).willThrow(
                new InvalidVerificationTransitionException(ACCOUNT_ID, ContractorVerificationStatus.REJECTED, ContractorVerificationStatus.APPROVED)
        );

        // when
        final var result = postAction(ADMIN_APPROVE_PATH, AccountRole.ADMIN, ACCOUNT_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error(result).getCode()).isEqualTo("INVALID_VERIFICATION_TRANSITION");
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-3", "abc"})
    void testGetContractorProfile_givenInvalidPathId_shouldReturnBadRequest(final String rawId, final SoftAssertions softly) throws IOException {
        // when
        final var result = getAs(BASE_PATH + "/admin/contractors/" + rawId, AccountRole.ADMIN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getCode()).isEqualTo("MALFORMED_REQUEST");
    }

    @Test
    void testListContractorProfiles_givenInvalidStatusParam_shouldReturnBadRequest(final SoftAssertions softly) throws IOException {
        // when
        final var result = mockMvc.get()
                .uri(ADMIN_LIST_PATH)
                .param("status", "INVALID_STATUS")
                .with(loggedInAs(AccountRole.CONSULTANT))
                .exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getCode()).isEqualTo("MALFORMED_REQUEST");
    }
}
