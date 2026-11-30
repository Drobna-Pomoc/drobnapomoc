package com.drobnapomoc.drobnapomoc.caregiver.application.service;

import com.drobnapomoc.drobnapomoc.caregiver.application.command.ConfirmCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.RequestCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.UpdateCaregiverClientCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverAccessLinkPort;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverAccountPort;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverDictionaryPort;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverLinkGrant;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverLinkRepository;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.caregiver.domain.NewCaregiverClient;
import com.drobnapomoc.drobnapomoc.caregiver.domain.event.CaregiverLinkRequestedEvent;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkNotFoundException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkStateConflictException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.time.Clock;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.APARTMENT_NUMBER;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_FIRST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_LAST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_PHONE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CLIENT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CREATED_AT;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.DISTRICT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.HOUSE_NUMBER;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.LINK_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.POSTAL_CODE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_FIRST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_LAST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_PHONE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.STREET;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.UPDATED_DISTRICT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.caregiverLink;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.caregiverSummary;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.clientLink;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.seniorAccountSummary;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class CaregiverServiceTest {

    private static final CurrentUser CAREGIVER_USER = new CurrentUser(
            CAREGIVER_ACCOUNT_ID, "caregiver@example.com", Set.of(AccountRole.CLIENT, AccountRole.CAREGIVER));
    private static final CurrentUser SENIOR_USER = new CurrentUser(
            SENIOR_ACCOUNT_ID, "senior@example.com", Set.of(AccountRole.CLIENT, AccountRole.CAREGIVER));

    @Mock
    private CaregiverLinkRepository repository;

    @Mock
    private CaregiverDictionaryPort dictionaryPort;

    @Mock
    private CaregiverAccountPort accountPort;

    @Mock
    private CaregiverAccessLinkPort accessLinkPort;

    @Mock
    private CurrentUserProvider currentUserProvider;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private CaregiverService service;

    @BeforeEach
    void setUp() {
        service = new CaregiverService(
                repository,
                dictionaryPort,
                accountPort,
                accessLinkPort,
                currentUserProvider,
                eventPublisher,
                Clock.fixed(CREATED_AT, ZoneOffset.UTC)
        );
    }

    @Test
    void testRequestLink_givenValidInputWithLocalPhone_shouldNormalizeCreateAndPublishEvent(final SoftAssertions softly) {
        // given
        givenCaregiverLoggedIn();
        given(dictionaryPort.districtExists(DISTRICT_ID)).willReturn(true);
        given(repository.hasLiveLinkByCaregiverAndPhone(CAREGIVER_ACCOUNT_ID, SENIOR_PHONE)).willReturn(false);
        final var created = caregiverLink(CaregiverLinkStatus.PENDING);
        final var expectedNewClient = new NewCaregiverClient(
                SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE, STREET, HOUSE_NUMBER, null, POSTAL_CODE, DISTRICT_ID);
        given(repository.createPending(CAREGIVER_ACCOUNT_ID, expectedNewClient, CREATED_AT)).willReturn(created);

        final var command = new RequestCaregiverLinkCommand(
                " " + SENIOR_FIRST_NAME + " ",
                " " + SENIOR_LAST_NAME + " ",
                "600987654",
                " " + STREET + " ",
                " " + HOUSE_NUMBER + " ",
                "   ",
                " " + POSTAL_CODE + " ",
                DISTRICT_ID
        );

        // when
        final var result = service.requestLink(command);

        // then
        final var eventCaptor = ArgumentCaptor.forClass(CaregiverLinkRequestedEvent.class);
        then(eventPublisher).should().publishEvent(eventCaptor.capture());
        softly.assertThat(result).isEqualTo(created);
        softly.assertThat(eventCaptor.getValue()).isEqualTo(new CaregiverLinkRequestedEvent(
                LINK_ID, CLIENT_ID, CAREGIVER_ACCOUNT_ID, SENIOR_PHONE,
                CAREGIVER_FIRST_NAME + " " + CAREGIVER_LAST_NAME, CREATED_AT));
    }

    @Test
    void testRequestLink_givenOwnPhoneAndBlankFieldsAndInvalidDistrict_shouldThrowValidationException() {
        // given
        givenCaregiverLoggedIn();
        given(dictionaryPort.districtExists(999L)).willReturn(false);
        final var command = new RequestCaregiverLinkCommand(
                "  ", " ", CAREGIVER_PHONE, " ", " ", null, POSTAL_CODE, 999L);

        // when & then
        assertThatThrownBy(() -> service.requestLink(command))
                .isInstanceOf(CaregiverValidationException.class)
                .satisfies(ex -> assertThat(((CaregiverValidationException) ex).violations())
                        .extracting(FieldViolation::field)
                        .containsExactly("firstName", "lastName", "street", "houseNumber", "districtId", "phone"));
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testRequestLink_givenExistingLiveLink_shouldThrowAlreadyExistsException() {
        // given
        givenCaregiverLoggedIn();
        given(dictionaryPort.districtExists(DISTRICT_ID)).willReturn(true);
        given(repository.hasLiveLinkByCaregiverAndPhone(CAREGIVER_ACCOUNT_ID, SENIOR_PHONE)).willReturn(true);
        final var command = new RequestCaregiverLinkCommand(
                SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE, STREET, HOUSE_NUMBER, APARTMENT_NUMBER, POSTAL_CODE, DISTRICT_ID);

        // when & then
        assertThatThrownBy(() -> service.requestLink(command))
                .isInstanceOf(CaregiverLinkAlreadyExistsException.class);
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testListAndGetMyClients_givenCaregiver_shouldReturnMatchingLinks(final SoftAssertions softly) {
        // given
        final var active = caregiverLink(CaregiverLinkStatus.ACTIVE);
        given(currentUserProvider.require()).willReturn(CAREGIVER_USER);
        given(repository.findByCaregiver(CAREGIVER_ACCOUNT_ID, CaregiverLinkStatus.ACTIVE)).willReturn(List.of(active));
        given(repository.findByIdAndCaregiver(LINK_ID, CAREGIVER_ACCOUNT_ID)).willReturn(Optional.of(active));
        given(repository.findByIdAndCaregiver(999L, CAREGIVER_ACCOUNT_ID)).willReturn(Optional.empty());

        // when & then
        softly.assertThat(service.listMyClients(CaregiverLinkStatus.ACTIVE)).containsExactly(active);
        softly.assertThat(service.getMyClient(LINK_ID)).isEqualTo(active);
        assertThatThrownBy(() -> service.getMyClient(999L)).isInstanceOf(CaregiverLinkNotFoundException.class);
    }

    @Test
    void testUpdateMyClient_givenActiveLink_shouldTrimAndReload() {
        // given
        final var active = caregiverLink(CaregiverLinkStatus.ACTIVE);
        given(currentUserProvider.require()).willReturn(CAREGIVER_USER);
        given(dictionaryPort.districtExists(UPDATED_DISTRICT_ID)).willReturn(true);
        given(repository.findByIdAndCaregiver(LINK_ID, CAREGIVER_ACCOUNT_ID)).willReturn(Optional.of(active));
        given(repository.updateActiveClient(
                LINK_ID, CAREGIVER_ACCOUNT_ID, SENIOR_FIRST_NAME, SENIOR_LAST_NAME,
                "ul. Długa", "8", "2", "20-002", UPDATED_DISTRICT_ID)).willReturn(true);
        given(repository.findById(LINK_ID)).willReturn(Optional.of(active));

        final var command = new UpdateCaregiverClientCommand(
                LINK_ID, " " + SENIOR_FIRST_NAME + " ", " " + SENIOR_LAST_NAME + " ",
                " ul. Długa ", " 8 ", " 2 ", " 20-002 ", UPDATED_DISTRICT_ID);

        // when
        final var result = service.updateMyClient(command);

        // then
        assertThat(result).isEqualTo(active);
    }

    @Test
    void testUpdateMyClient_givenPendingLink_shouldThrowStateConflict() {
        // given
        given(currentUserProvider.require()).willReturn(CAREGIVER_USER);
        given(dictionaryPort.districtExists(DISTRICT_ID)).willReturn(true);
        given(repository.findByIdAndCaregiver(LINK_ID, CAREGIVER_ACCOUNT_ID))
                .willReturn(Optional.of(caregiverLink(CaregiverLinkStatus.PENDING)));
        final var command = new UpdateCaregiverClientCommand(
                LINK_ID, SENIOR_FIRST_NAME, SENIOR_LAST_NAME, STREET, HOUSE_NUMBER, null, POSTAL_CODE, DISTRICT_ID);

        // when & then
        assertThatThrownBy(() -> service.updateMyClient(command))
                .isInstanceOf(CaregiverLinkStateConflictException.class)
                .hasMessageContaining("aktywnego");
    }

    @Test
    void testUpdateMyClient_givenInvalidFields_shouldThrowValidationExceptionWithoutQueryingRepository() {
        // given
        given(dictionaryPort.districtExists(999L)).willReturn(false);
        final var command = new UpdateCaregiverClientCommand(
                LINK_ID, " ", SENIOR_LAST_NAME, STREET, HOUSE_NUMBER, null, POSTAL_CODE, 999L);

        // when & then
        assertThatThrownBy(() -> service.updateMyClient(command))
                .isInstanceOf(CaregiverValidationException.class)
                .satisfies(ex -> assertThat(((CaregiverValidationException) ex).violations())
                        .extracting(FieldViolation::field)
                        .containsExactly("firstName", "districtId"));
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testRevokeMyClientLink_givenPendingAndRevokedLinks_shouldRevokeOnlyLiveLink() {
        // given
        final var pending = caregiverLink(CaregiverLinkStatus.PENDING);
        final var revoked = caregiverLink(CaregiverLinkStatus.REVOKED);
        given(currentUserProvider.require()).willReturn(CAREGIVER_USER);
        given(repository.findByIdAndCaregiver(LINK_ID, CAREGIVER_ACCOUNT_ID))
                .willReturn(Optional.of(pending))
                .willReturn(Optional.of(revoked));
        given(repository.revokeByCaregiver(LINK_ID, CAREGIVER_ACCOUNT_ID, CREATED_AT)).willReturn(true);
        given(repository.findById(LINK_ID)).willReturn(Optional.of(revoked));

        // when
        final var result = service.revokeMyClientLink(LINK_ID);

        // then
        assertThat(result).isEqualTo(revoked);
        assertThatThrownBy(() -> service.revokeMyClientLink(LINK_ID))
                .isInstanceOf(CaregiverLinkStateConflictException.class);
    }

    @Test
    void testClientCaregiverFlow_givenSeniorAccount_shouldListAcceptRejectAndRevoke(final SoftAssertions softly) {
        // given
        final var pending = clientLink(CaregiverLinkStatus.PENDING);
        final var active = clientLink(CaregiverLinkStatus.ACTIVE);
        final var rejected = clientLink(CaregiverLinkStatus.REJECTED);
        final var revoked = clientLink(CaregiverLinkStatus.REVOKED);
        givenSeniorLoggedIn();
        given(repository.findForClientAccount(SENIOR_ACCOUNT_ID, SENIOR_PHONE, null)).willReturn(List.of(pending));
        given(repository.findClientViewByIdForAccount(LINK_ID, SENIOR_ACCOUNT_ID, SENIOR_PHONE))
                .willReturn(Optional.of(pending))
                .willReturn(Optional.of(pending))
                .willReturn(Optional.of(active));
        given(repository.activateWithConsent(
                LINK_ID, SENIOR_ACCOUNT_ID, ConsentSource.WEB_FORM, null, CaregiverService.POLICY_VERSION, CREATED_AT))
                .willReturn(true);
        given(repository.rejectPending(LINK_ID, CREATED_AT)).willReturn(true);
        given(repository.revokeActiveByClientAccount(LINK_ID, SENIOR_ACCOUNT_ID, CREATED_AT)).willReturn(true);
        given(repository.findClientViewById(LINK_ID))
                .willReturn(Optional.of(active))
                .willReturn(Optional.of(rejected))
                .willReturn(Optional.of(revoked));

        // when & then
        softly.assertThat(service.listMyCaregivers(null)).containsExactly(pending);
        softly.assertThat(service.acceptCaregiverLink(LINK_ID)).isEqualTo(active);
        softly.assertThat(service.rejectCaregiverLink(LINK_ID)).isEqualTo(rejected);
        softly.assertThat(service.revokeMyCaregiver(LINK_ID)).isEqualTo(revoked);
    }

    @Test
    void testClientCaregiverGuards_givenMissingOrWrongStatus_shouldThrowNotFoundOrConflict() {
        // given
        givenSeniorLoggedIn();
        given(repository.findClientViewByIdForAccount(999L, SENIOR_ACCOUNT_ID, SENIOR_PHONE))
                .willReturn(Optional.empty());
        given(repository.findClientViewByIdForAccount(LINK_ID, SENIOR_ACCOUNT_ID, SENIOR_PHONE))
                .willReturn(Optional.of(clientLink(CaregiverLinkStatus.ACTIVE)))
                .willReturn(Optional.of(clientLink(CaregiverLinkStatus.PENDING)));

        // when & then
        assertThatThrownBy(() -> service.acceptCaregiverLink(999L))
                .isInstanceOf(CaregiverLinkNotFoundException.class);
        assertThatThrownBy(() -> service.rejectCaregiverLink(LINK_ID))
                .isInstanceOf(CaregiverLinkStateConflictException.class);
        assertThatThrownBy(() -> service.revokeMyCaregiver(LINK_ID))
                .isInstanceOf(CaregiverLinkStateConflictException.class);
    }

    @Test
    void testConfirmAndDeclinePorts_givenPendingAndNonPendingLinks_shouldAttachMatchedAccountOrReject(
            final SoftAssertions softly
    ) {
        // given
        final var pending = caregiverLink(CaregiverLinkStatus.PENDING);
        final var active = caregiverLink(CaregiverLinkStatus.ACTIVE);
        final var rejected = caregiverLink(CaregiverLinkStatus.REJECTED);
        given(repository.findById(LINK_ID))
                .willReturn(Optional.of(pending))
                .willReturn(Optional.of(active))
                .willReturn(Optional.of(pending))
                .willReturn(Optional.of(rejected))
                .willReturn(Optional.of(active));
        given(accountPort.findSingleActiveAccountIdByPhone(SENIOR_PHONE)).willReturn(Optional.of(SENIOR_ACCOUNT_ID));
        given(repository.activateWithConsent(
                LINK_ID, SENIOR_ACCOUNT_ID, ConsentSource.MOBILE_APP, null, CaregiverService.POLICY_VERSION, CREATED_AT))
                .willReturn(true);
        given(repository.rejectPending(LINK_ID, CREATED_AT)).willReturn(true);

        // when
        final var confirmed = service.confirm(new ConfirmCaregiverLinkCommand(LINK_ID, ConsentSource.MOBILE_APP, null));
        final var declined = service.decline(LINK_ID);

        // then
        softly.assertThat(confirmed).isEqualTo(active);
        softly.assertThat(declined).isEqualTo(rejected);
        assertThatThrownBy(() -> service.confirm(new ConfirmCaregiverLinkCommand(LINK_ID, ConsentSource.MOBILE_APP, null)))
                .isInstanceOf(CaregiverLinkStateConflictException.class);
        then(repository).should(never()).updateActiveClient(
                LINK_ID, CAREGIVER_ACCOUNT_ID, SENIOR_FIRST_NAME, SENIOR_LAST_NAME,
                STREET, HOUSE_NUMBER, APARTMENT_NUMBER, POSTAL_CODE, DISTRICT_ID);
    }

    @Test
    void testConfirm_givenConcurrentStatusChange_shouldThrowStateConflict() {
        // given
        given(repository.findById(LINK_ID)).willReturn(Optional.of(caregiverLink(CaregiverLinkStatus.PENDING)));
        given(accountPort.findSingleActiveAccountIdByPhone(SENIOR_PHONE)).willReturn(Optional.empty());
        given(repository.activateWithConsent(
                LINK_ID, null, ConsentSource.PHONE, 6L, CaregiverService.POLICY_VERSION, CREATED_AT))
                .willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.confirm(new ConfirmCaregiverLinkCommand(LINK_ID, ConsentSource.PHONE, 6L)))
                .isInstanceOf(CaregiverLinkStateConflictException.class);
    }

    @Test
    void testCanUseClientForRequest_givenAccountAndClient_shouldDelegateToRepository(final SoftAssertions softly) {
        // given
        given(repository.canUseClientForRequest(CAREGIVER_ACCOUNT_ID, CLIENT_ID)).willReturn(true);
        given(repository.canUseClientForRequest(99L, CLIENT_ID)).willReturn(false);

        // when & then
        softly.assertThat(service.canUseClientForRequest(CAREGIVER_ACCOUNT_ID, CLIENT_ID)).isTrue();
        softly.assertThat(service.canUseClientForRequest(99L, CLIENT_ID)).isFalse();
    }

    @Test
    void testGetAndAcceptThroughLink_givenPendingLink_shouldActivateMarkUsedAndRevoke(final SoftAssertions softly) {
        // given
        final var token = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
        final var pendingClientView = clientLink(CaregiverLinkStatus.PENDING);
        final var activeClientView = clientLink(CaregiverLinkStatus.ACTIVE);
        given(accessLinkPort.verifyConfirmCaregiver(token)).willReturn(new CaregiverLinkGrant(77L, LINK_ID));
        given(repository.findClientViewById(LINK_ID))
                .willReturn(Optional.of(pendingClientView))
                .willReturn(Optional.of(activeClientView));
        given(repository.findById(LINK_ID)).willReturn(Optional.of(caregiverLink(CaregiverLinkStatus.PENDING)));
        given(accountPort.findSingleActiveAccountIdByPhone(SENIOR_PHONE)).willReturn(Optional.of(SENIOR_ACCOUNT_ID));
        given(repository.activateWithConsent(
                LINK_ID, SENIOR_ACCOUNT_ID, ConsentSource.WEB_FORM, null, CaregiverService.POLICY_VERSION, CREATED_AT))
                .willReturn(true);

        // when
        final var invitation = service.getForLink(token);
        final var accepted = service.acceptThroughLink(token);

        // then
        softly.assertThat(invitation).isEqualTo(pendingClientView);
        softly.assertThat(accepted).isEqualTo(activeClientView);
        then(accessLinkPort).should().markUsed(77L);
        then(accessLinkPort).should().revokeForCaregiverLink(LINK_ID, CREATED_AT);
    }

    @Test
    void testRejectThroughLink_givenPendingAndNonPendingLink_shouldRejectAndMarkUsedOrConflict() {
        // given
        final var token = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
        final var rejectedClientView = clientLink(CaregiverLinkStatus.REJECTED);
        given(accessLinkPort.verifyConfirmCaregiver(token)).willReturn(new CaregiverLinkGrant(78L, LINK_ID));
        given(repository.findById(LINK_ID))
                .willReturn(Optional.of(caregiverLink(CaregiverLinkStatus.PENDING)))
                .willReturn(Optional.of(caregiverLink(CaregiverLinkStatus.ACTIVE)));
        given(repository.rejectPending(LINK_ID, CREATED_AT)).willReturn(true);
        given(repository.findClientViewById(LINK_ID)).willReturn(Optional.of(rejectedClientView));

        // when
        final var rejected = service.rejectThroughLink(token);

        // then
        assertThat(rejected).isEqualTo(rejectedClientView);
        then(accessLinkPort).should().markUsed(78L);
        then(accessLinkPort).should().revokeForCaregiverLink(LINK_ID, CREATED_AT);
        assertThatThrownBy(() -> service.rejectThroughLink(token))
                .isInstanceOf(CaregiverLinkStateConflictException.class);
    }

    private void givenCaregiverLoggedIn() {
        given(currentUserProvider.require()).willReturn(CAREGIVER_USER);
        given(accountPort.findAccountById(CAREGIVER_ACCOUNT_ID)).willReturn(Optional.of(caregiverSummary()));
    }

    private void givenSeniorLoggedIn() {
        given(currentUserProvider.require()).willReturn(SENIOR_USER);
        given(accountPort.findAccountById(SENIOR_ACCOUNT_ID)).willReturn(Optional.of(seniorAccountSummary()));
    }
}
