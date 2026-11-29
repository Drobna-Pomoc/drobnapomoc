package com.drobnapomoc.drobnapomoc.contractor.application.service;

import com.drobnapomoc.drobnapomoc.contractor.application.command.SubmitContractorApplicationCommand;
import com.drobnapomoc.drobnapomoc.contractor.application.command.UpdateContractorProfileCommand;
import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorAccountRolePort;
import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorDictionaryPort;
import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorProfileRepository;
import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorAccount;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorApplication;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorApplicationAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotApprovedException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorProfileNotFoundException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.ContractorValidationException;
import com.drobnapomoc.drobnapomoc.contractor.domain.exception.InvalidVerificationTransitionException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class ContractorServiceTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final Instant NOW = Instant.parse("2026-11-28T12:00:00Z");
    private static final long ACCOUNT_ID = 42L;
    private static final long CONSULTANT_ID = 6L;
    private static final String REJECTION_REASON = "Brak doświadczenia";

    @Mock
    private ContractorProfileRepository repository;

    @Mock
    private ContractorAccountRolePort accountRolePort;

    @Mock
    private ContractorDictionaryPort dictionaryPort;

    @Mock
    private CurrentUserProvider currentUserProvider;

    private ContractorService service;

    @BeforeEach
    void setUp() {
        service = new ContractorService(
                repository,
                accountRolePort,
                dictionaryPort,
                currentUserProvider,
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    private static CurrentUser user(final long id, final AccountRole role) {
        return new CurrentUser(id, "user" + id + "@example.com", Set.of(role));
    }

    private static ContractorProfile sampleProfile(final ContractorVerificationStatus status) {
        return new ContractorProfile(
                ACCOUNT_ID,
                status,
                "Hydraulik",
                "Notatka",
                status == ContractorVerificationStatus.REJECTED ? REJECTION_REASON : null,
                status == ContractorVerificationStatus.PENDING ? null : CONSULTANT_ID,
                status == ContractorVerificationStatus.PENDING ? null : NOW,
                NOW,
                Set.of(1L),
                Set.of(1L)
        );
    }

    private static AdminContractorProfile sampleAdminProfile(final ContractorVerificationStatus status) {
        return new AdminContractorProfile(
                new ContractorAccount(ACCOUNT_ID, "czeslaw@example.com", "Czesław", "Fachowiec", "+48600000003"),
                sampleProfile(status)
        );
    }

    @Test
    void testSubmitApplication_givenNoExistingProfile_shouldNormalizeAndCreateApplication(final SoftAssertions softly) {
        // given
        final var command = new SubmitContractorApplicationCommand("  Hydraulik  ", "   ");
        final var saved = sampleProfile(ContractorVerificationStatus.PENDING);
        final var captor = ArgumentCaptor.forClass(ContractorApplication.class);
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CLIENT));
        given(repository.findByAccountId(ACCOUNT_ID)).willReturn(Optional.empty());
        given(repository.createApplication(captor.capture())).willReturn(saved);

        // when
        final var result = service.submitApplication(command);

        // then
        softly.assertThat(result).isEqualTo(saved);
        softly.assertThat(captor.getValue().accountId()).isEqualTo(ACCOUNT_ID);
        softly.assertThat(captor.getValue().bio()).isEqualTo("Hydraulik");
        softly.assertThat(captor.getValue().applicationNote()).isNull();
        softly.assertThat(captor.getValue().submittedAt()).isEqualTo(NOW);
    }

    @Test
    void testSubmitApplication_givenRejectedProfile_shouldResubmitAndReloadProfile() {
        // given
        final var command = new SubmitContractorApplicationCommand("Nowe bio", "Poprawiony wniosek");
        final var pending = sampleProfile(ContractorVerificationStatus.PENDING);
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CLIENT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.REJECTED)))
                .willReturn(Optional.of(pending));
        given(repository.resubmitApplication(any(ContractorApplication.class))).willReturn(true);

        // when
        final var result = service.submitApplication(command);

        // then
        assertThat(result).isEqualTo(pending);
        then(repository).should(never()).createApplication(any());
    }

    @Test
    void testSubmitApplication_givenPendingProfile_shouldThrowAlreadyExistsException() {
        // given
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CLIENT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.PENDING)));

        // when & then
        assertThatThrownBy(() -> service.submitApplication(new SubmitContractorApplicationCommand(null, null)))
                .isInstanceOf(ContractorApplicationAlreadyExistsException.class);
    }

    @Test
    void testSubmitApplication_givenTooLongFields_shouldReportAllViolations() {
        // given
        final var tooLong = "a".repeat(2001);
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CLIENT));

        // when & then
        assertThatThrownBy(() -> service.submitApplication(new SubmitContractorApplicationCommand(tooLong, tooLong)))
                .isInstanceOfSatisfying(ContractorValidationException.class, ex ->
                        assertThat(ex.violations()).containsExactlyInAnyOrder(
                                new FieldViolation("bio", ContractorService.BIO_TOO_LONG),
                                new FieldViolation("applicationNote", ContractorService.APPLICATION_NOTE_TOO_LONG)
                        )
                );
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testGetMine_givenExistingProfile_shouldReturnProfile() {
        // given
        final var profile = sampleProfile(ContractorVerificationStatus.APPROVED);
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CONTRACTOR));
        given(repository.findByAccountId(ACCOUNT_ID)).willReturn(Optional.of(profile));

        // when & then
        assertThat(service.getMine()).isEqualTo(profile);
    }

    @Test
    void testGetMine_givenMissingProfile_shouldThrowNotFound() {
        // given
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CLIENT));
        given(repository.findByAccountId(ACCOUNT_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getMine())
                .isInstanceOf(ContractorProfileNotFoundException.class);
    }

    @Test
    void testUpdateMine_givenApprovedProfileAndValidDictionaries_shouldUpdateProfile() {
        // given
        final var updated = sampleProfile(ContractorVerificationStatus.APPROVED);
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CONTRACTOR));
        given(repository.findByAccountId(ACCOUNT_ID)).willReturn(Optional.of(updated));
        given(dictionaryPort.activeCategoryExists(1L)).willReturn(true);
        given(dictionaryPort.districtExists(2L)).willReturn(true);
        given(repository.updateProfile(ACCOUNT_ID, "Nowy opis", Set.of(1L), Set.of(2L))).willReturn(updated);

        // when
        final var result = service.updateMine(new UpdateContractorProfileCommand("  Nowy opis  ", Set.of(1L), Set.of(2L)));

        // then
        assertThat(result).isEqualTo(updated);
    }

    @Test
    void testUpdateMine_givenPendingProfile_shouldThrowNotApprovedException() {
        // given
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CLIENT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.PENDING)));

        // when & then
        assertThatThrownBy(() -> service.updateMine(new UpdateContractorProfileCommand("Bio", Set.of(1L), Set.of(1L))))
                .isInstanceOf(ContractorProfileNotApprovedException.class);
        then(dictionaryPort).shouldHaveNoInteractions();
    }

    @Test
    void testUpdateMine_givenInvalidBioCategoryAndDistrict_shouldReportAllViolations() {
        // given
        final var tooLongBio = "x".repeat(2001);
        given(currentUserProvider.require()).willReturn(user(ACCOUNT_ID, AccountRole.CONTRACTOR));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.APPROVED)));
        given(dictionaryPort.activeCategoryExists(99L)).willReturn(false);
        given(dictionaryPort.districtExists(88L)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.updateMine(new UpdateContractorProfileCommand(tooLongBio, Set.of(99L), Set.of(88L))))
                .isInstanceOfSatisfying(ContractorValidationException.class, ex ->
                        assertThat(ex.violations()).containsExactlyInAnyOrder(
                                new FieldViolation("bio", ContractorService.BIO_TOO_LONG),
                                new FieldViolation("categoryIds", ContractorService.CATEGORY_NOT_FOUND),
                                new FieldViolation("districtIds", ContractorService.DISTRICT_NOT_FOUND)
                        )
                );
    }

    @Test
    void testListAll_givenStatusFilter_shouldDelegateToRepository() {
        // given
        final var item = sampleAdminProfile(ContractorVerificationStatus.PENDING);
        given(repository.findAllAdmin(ContractorVerificationStatus.PENDING, FIRST_PAGE)).willReturn(Page.of(List.of(item), FIRST_PAGE, 1));

        // when & then
        assertThat(service.listAll(ContractorVerificationStatus.PENDING, FIRST_PAGE).items()).containsExactly(item);
    }

    @Test
    void testGet_givenExistingProfile_shouldReturnAdminProfile() {
        // given
        final var item = sampleAdminProfile(ContractorVerificationStatus.PENDING);
        given(repository.findAdminByAccountId(ACCOUNT_ID)).willReturn(Optional.of(item));

        // when & then
        assertThat(service.get(ACCOUNT_ID)).isEqualTo(item);
    }

    @Test
    void testApprove_givenPendingProfile_shouldApproveAndGrantContractorRole() {
        // given
        final var approved = sampleAdminProfile(ContractorVerificationStatus.APPROVED);
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.CONSULTANT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.PENDING)));
        given(repository.approve(ACCOUNT_ID, CONSULTANT_ID, NOW)).willReturn(true);
        given(repository.findAdminByAccountId(ACCOUNT_ID)).willReturn(Optional.of(approved));

        // when
        final var result = service.approve(ACCOUNT_ID);

        // then
        assertThat(result).isEqualTo(approved);
        then(accountRolePort).should().grantContractorRole(ACCOUNT_ID);
    }

    @Test
    void testApprove_givenSuspendedProfile_shouldReinstateAndGrantContractorRole() {
        // given
        final var approved = sampleAdminProfile(ContractorVerificationStatus.APPROVED);
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.ADMIN));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.SUSPENDED)));
        given(repository.approve(ACCOUNT_ID, CONSULTANT_ID, NOW)).willReturn(true);
        given(repository.findAdminByAccountId(ACCOUNT_ID)).willReturn(Optional.of(approved));

        // when
        final var result = service.approve(ACCOUNT_ID);

        // then
        assertThat(result).isEqualTo(approved);
        then(accountRolePort).should().grantContractorRole(ACCOUNT_ID);
    }

    @Test
    void testApprove_givenRejectedProfile_shouldThrowInvalidTransition() {
        // given
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.CONSULTANT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.REJECTED)));

        // when & then
        assertThatThrownBy(() -> service.approve(ACCOUNT_ID))
                .isInstanceOf(InvalidVerificationTransitionException.class);
        then(accountRolePort).shouldHaveNoInteractions();
    }

    @Test
    void testReject_givenPendingProfileAndValidReason_shouldRejectWithTrimmedReason() {
        // given
        final var rejected = sampleAdminProfile(ContractorVerificationStatus.REJECTED);
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.CONSULTANT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.PENDING)));
        given(repository.reject(ACCOUNT_ID, REJECTION_REASON, CONSULTANT_ID, NOW)).willReturn(true);
        given(repository.findAdminByAccountId(ACCOUNT_ID)).willReturn(Optional.of(rejected));

        // when
        final var result = service.reject(ACCOUNT_ID, "  " + REJECTION_REASON + "  ");

        // then
        assertThat(result).isEqualTo(rejected);
    }

    @Test
    void testReject_givenBlankOrTooLongReason_shouldThrowValidationException() {
        // given
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.CONSULTANT));

        // when & then
        assertThatThrownBy(() -> service.reject(ACCOUNT_ID, "   "))
                .isInstanceOfSatisfying(ContractorValidationException.class, ex ->
                        assertThat(ex.violations()).containsExactly(new FieldViolation("reason", ContractorService.REASON_EMPTY))
                );
        assertThatThrownBy(() -> service.reject(ACCOUNT_ID, "r".repeat(1001)))
                .isInstanceOfSatisfying(ContractorValidationException.class, ex ->
                        assertThat(ex.violations()).containsExactly(new FieldViolation("reason", ContractorService.REASON_TOO_LONG))
                );
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testReject_givenApprovedProfile_shouldThrowInvalidTransition() {
        // given
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.CONSULTANT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.APPROVED)));

        // when & then
        assertThatThrownBy(() -> service.reject(ACCOUNT_ID, REJECTION_REASON))
                .isInstanceOf(InvalidVerificationTransitionException.class);
    }

    @Test
    void testSuspend_givenApprovedProfile_shouldSuspendWithoutTouchingAccountRole() {
        // given
        final var suspended = sampleAdminProfile(ContractorVerificationStatus.SUSPENDED);
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.ADMIN));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.APPROVED)));
        given(repository.suspend(ACCOUNT_ID, CONSULTANT_ID, NOW)).willReturn(true);
        given(repository.findAdminByAccountId(ACCOUNT_ID)).willReturn(Optional.of(suspended));

        // when
        final var result = service.suspend(ACCOUNT_ID);

        // then
        assertThat(result).isEqualTo(suspended);
        then(accountRolePort).shouldHaveNoInteractions();
    }

    @Test
    void testSuspend_givenPendingProfile_shouldThrowInvalidTransition() {
        // given
        given(currentUserProvider.require()).willReturn(user(CONSULTANT_ID, AccountRole.CONSULTANT));
        given(repository.findByAccountId(ACCOUNT_ID))
                .willReturn(Optional.of(sampleProfile(ContractorVerificationStatus.PENDING)));

        // when & then
        assertThatThrownBy(() -> service.suspend(ACCOUNT_ID))
                .isInstanceOf(InvalidVerificationTransitionException.class);
    }

    @Test
    void testIsApproved_givenApprovedProfile_shouldDelegateToRepository() {
        // given
        given(repository.isApproved(ACCOUNT_ID)).willReturn(true);

        // when & then
        assertThat(service.isApproved(ACCOUNT_ID)).isTrue();
    }
}
