package com.drobnapomoc.drobnapomoc.servicerequest.application.service;

import com.drobnapomoc.drobnapomoc.servicerequest.application.ServiceRequestProperties;
import com.drobnapomoc.drobnapomoc.servicerequest.application.command.ClientCommand;
import com.drobnapomoc.drobnapomoc.servicerequest.application.command.CreateServiceRequestCommand;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.PriceEstimatorPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestAccessLinkPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestCaregiverPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestConsentPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestContractorPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestDictionaryPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestRepository;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NewServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.PriceEstimate;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.RequestChannel;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestRecipients;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.event.ServiceRequestCreatedEvent;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.event.ServiceRequestsClosedEvent;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotCancellableException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotFoundException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestValidationException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AdminServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AvailabilityRange;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.MyServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.OpenServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.PlaceFilter;
import com.drobnapomoc.drobnapomoc.shared.domain.ServiceCategory;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.support.TransactionOperations;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

@ExtendWith(MockitoExtension.class)
class ServiceRequestServiceTest {

    private static final PlaceFilter NO_PLACE = new PlaceFilter(Set.of(), Set.of());
    private static final AvailabilityRange ANY_TIME = new AvailabilityRange(null, null);
    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final Instant NOW = Instant.parse("2026-11-23T11:00:00Z");
    private static final Instant EXPIRES_AT = Instant.parse("2026-12-07T11:00:00Z");
    private static final long CATEGORY_ID = 3L;
    private static final String CATEGORY_NAME = "Hydraulik";
    private static final long DISTRICT_ID = 7L;
    private static final long ACCOUNT_ID = 123L;
    private static final long CLIENT_ID = 15L;
    private static final long CONSENT_ID = 42L;
    private static final long REQUEST_ID = 1024L;
    private static final long MISSING_ID = 99L;
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final String DESCRIPTION = "Cieknie kran w kuchni, trzeba wymienić uszczelkę.";
    private static final String EMPTY_FIELD = "Pole nie może być puste.";
    private static final String CANCEL_REASON = "Usterkę naprawił sąsiad.";
    private static final Set<ServiceRequestStatus> ASSIGNED_STATUSES =
            Set.of(ServiceRequestStatus.ACCEPTED, ServiceRequestStatus.IN_PROGRESS);

    @Mock
    private ServiceRequestRepository repository;

    @Mock
    private ServiceRequestDictionaryPort dictionaryPort;


    @Mock
    private PriceEstimatorPort priceEstimator;

    @Mock
    private ServiceRequestContractorPort contractorPort;

    @Mock
    private ServiceRequestAccessLinkPort accessLinkPort;

    @Mock
    private ServiceRequestCaregiverPort caregiverPort;

    @Mock
    private ServiceRequestConsentPort consentPort;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private ServiceRequestService service;

    @BeforeEach
    void setUp() {
        service = new ServiceRequestService(
                repository,
                dictionaryPort,
                priceEstimator,
                contractorPort,
                accessLinkPort,
                caregiverPort,
                consentPort,
                eventPublisher,
                TransactionOperations.withoutTransaction(),
                new ServiceRequestProperties(Duration.ofDays(14)),
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    @Test
    void testCreate_givenAnonymousValidCommand_shouldStoreNormalizedRequestWithDefaults() {
        // given
        givenDictionaryEntriesExist();
        givenNewClientAndConsentStored();
        givenStoredRequest();

        // when
        service.create(null, validCommand());

        // then
        then(repository).should().createClient(
                new ServiceRequestClient("Janina", "Nowak", "+48600123456", "ul. Lipowa", "12A", null, "20-001", DISTRICT_ID)
        );
        then(consentPort).should().recordDataProcessing(null, CLIENT_ID, NOW);
        assertThat(savedRequest()).isEqualTo(new NewServiceRequest(
                CLIENT_ID, CONSENT_ID, CATEGORY_ID, DESCRIPTION, null, null, NotifyTarget.CLIENT,
                RequestChannel.WEB_FORM, null, EXPIRES_AT, null, null
        ));
    }

    @Test
    void testFindRecipients_givenStoredRequest_shouldReturnItsRecipients() {
        // given
        final var recipients = new ServiceRequestRecipients(
                REQUEST_ID, NotifyTarget.CLIENT, "+48600123456", null, EXPIRES_AT);
        given(repository.findRecipients(REQUEST_ID)).willReturn(Optional.of(recipients));

        // when & then
        assertThat(service.findRecipients(REQUEST_ID)).contains(recipients);
    }

    @Test
    void testGetForLink_givenTrackingLink_shouldReturnRequest() {
        // given
        given(accessLinkPort.verifyTracking(TOKEN)).willReturn(REQUEST_ID);
        given(repository.findById(REQUEST_ID)).willReturn(Optional.of(sampleRequest()));

        // when & then
        assertThat(service.getForLink(TOKEN)).isEqualTo(sampleRequest());
    }

    @Test
    void testCreate_givenExistingClientIdOfActiveCaregiver_shouldReuseClientId() {
        // given
        given(dictionaryPort.findActiveCategory(CATEGORY_ID)).willReturn(Optional.of(new ServiceCategory(CATEGORY_ID, "Hydraulik")));
        given(caregiverPort.canUseClientForRequest(ACCOUNT_ID, CLIENT_ID)).willReturn(true);
        given(consentPort.recordDataProcessing(ACCOUNT_ID, CLIENT_ID, NOW)).willReturn(CONSENT_ID);
        givenStoredRequest();

        // when
        service.create(ACCOUNT_ID, new CreateServiceRequestCommand(
                CLIENT_ID, null, CATEGORY_ID, DESCRIPTION, null, null, NotifyTarget.CAREGIVER, true));

        // then
        then(repository).should(never()).createClient(any());
        then(consentPort).should().recordDataProcessing(ACCOUNT_ID, CLIENT_ID, NOW);
        assertThat(savedRequest()).isEqualTo(new NewServiceRequest(
                CLIENT_ID, CONSENT_ID, CATEGORY_ID, DESCRIPTION, null, null, NotifyTarget.CAREGIVER,
                RequestChannel.WEB_FORM, ACCOUNT_ID, EXPIRES_AT, null, null
        ));
    }

    @Test
    void testCreate_givenDataProcessingConsentFalse_shouldThrowValidation() {
        // given
        givenDictionaryEntriesExist();

        // when
        final var violations = violationsOf(new CreateServiceRequestCommand(
                null, clientWithPadding(), CATEGORY_ID, DESCRIPTION, null, null, null, false));

        // then
        assertThat(violations).containsExactly(
                new FieldViolation("dataProcessingConsent", ServiceRequestService.CONSENT_REQUIRED)
        );
        then(consentPort).shouldHaveNoInteractions();
    }

    @Test
    void testCreate_givenNeitherClientNorClientId_shouldThrowValidation() {
        // given
        given(dictionaryPort.findActiveCategory(CATEGORY_ID)).willReturn(Optional.of(new ServiceCategory(CATEGORY_ID, "Hydraulik")));

        // when & then
        assertThatThrownBy(() -> service.create(null,
                new CreateServiceRequestCommand(null, null, CATEGORY_ID, DESCRIPTION, null, null, null, true)))
                .isInstanceOfSatisfying(ServiceRequestValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation("client", ServiceRequestService.CLIENT_REQUIRED)));
    }

    @Test
    void testCreate_givenBothClientAndClientId_shouldThrowValidation() {
        // given
        given(dictionaryPort.findActiveCategory(CATEGORY_ID)).willReturn(Optional.of(new ServiceCategory(CATEGORY_ID, "Hydraulik")));

        // when & then
        assertThatThrownBy(() -> service.create(ACCOUNT_ID,
                new CreateServiceRequestCommand(15L, clientWithPadding(), CATEGORY_ID, DESCRIPTION, null, null, null, true)))
                .isInstanceOfSatisfying(ServiceRequestValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation("clientId", ServiceRequestService.CLIENT_AND_CLIENT_ID_CONFLICT)));
    }

    @Test
    void testCreate_givenUnauthorizedClientId_shouldThrowValidation() {
        // given
        given(dictionaryPort.findActiveCategory(CATEGORY_ID)).willReturn(Optional.of(new ServiceCategory(CATEGORY_ID, "Hydraulik")));
        given(caregiverPort.canUseClientForRequest(ACCOUNT_ID, 15L)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.create(ACCOUNT_ID,
                new CreateServiceRequestCommand(15L, null, CATEGORY_ID, DESCRIPTION, null, null, null, true)))
                .isInstanceOfSatisfying(ServiceRequestValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation("clientId", ServiceRequestService.CLIENT_ID_INVALID)));
    }

    @Test
    void testCreate_givenValidCommand_shouldReturnStoredRequest() {
        // given
        givenDictionaryEntriesExist();
        givenNewClientAndConsentStored();
        givenStoredRequest();

        // when
        final var result = service.create(null, validCommand());

        // then
        assertThat(result).isEqualTo(sampleRequest());
        then(eventPublisher).should().publishEvent(new ServiceRequestCreatedEvent(
                sampleRequest().id(), sampleRequest().notifyTarget(), sampleRequest().createdAt()));
    }

    @Test
    void testCreate_givenLoggedInAccount_shouldAttributeRequestToIt() {
        // given
        givenDictionaryEntriesExist();
        givenNewClientAndConsentStored();
        givenStoredRequest();

        // when
        service.create(ACCOUNT_ID, command(clientWithPadding(), DESCRIPTION, null, null, NotifyTarget.CAREGIVER));

        // then
        final var saved = savedRequest();
        assertThat(saved.createdBy()).isEqualTo(ACCOUNT_ID);
        assertThat(saved.notifyTarget()).isEqualTo(NotifyTarget.CAREGIVER);
        then(consentPort).should().recordDataProcessing(ACCOUNT_ID, CLIENT_ID, NOW);
    }

    @Test
    void testCreate_givenPreferredWindow_shouldKeepIt() {
        // given
        givenDictionaryEntriesExist();
        givenNewClientAndConsentStored();
        givenStoredRequest();
        final var from = NOW.plus(Duration.ofDays(1));
        final var to = from.plus(Duration.ofHours(6));

        // when
        service.create(null, command(clientWithPadding(), DESCRIPTION, from, to, null));

        // then
        final var saved = savedRequest();
        assertThat(saved.preferredFrom()).isEqualTo(from);
        assertThat(saved.preferredTo()).isEqualTo(to);
    }

    @Test
    void testCreate_givenEstimateFromModel_shouldStoreItWithEstimatedAtNow() {
        // given
        givenDictionaryEntriesExist();
        givenNewClientAndConsentStored();
        given(priceEstimator.estimate(CATEGORY_NAME, DESCRIPTION)).willReturn(Optional.of(new PriceEstimate(8000L, 15000L)));
        given(repository.create(any())).willReturn(sampleRequest());

        // when
        service.create(null, validCommand());

        // then
        final var saved = savedRequest();
        assertThat(saved.estimate()).isEqualTo(new PriceEstimate(8000L, 15000L));
        assertThat(saved.estimatedAt()).isEqualTo(NOW);
    }

    @Test
    void testCreate_givenValidCommand_shouldAskEstimatorWithCategoryNameAndTrimmedDescription() {
        // given
        givenDictionaryEntriesExist();
        givenNewClientAndConsentStored();
        givenStoredRequest();

        // when
        service.create(null, command(clientWithPadding(), "  " + DESCRIPTION + "  ", null, null, null));

        // then
        then(priceEstimator).should().estimate(CATEGORY_NAME, DESCRIPTION);
    }

    @Test
    void testCreate_givenSeveralBusinessViolations_shouldReportAllAtOnce() {
        // given
        given(dictionaryPort.findActiveCategory(CATEGORY_ID)).willReturn(Optional.empty());
        given(dictionaryPort.districtExists(DISTRICT_ID)).willReturn(false);
        final var from = NOW.plus(Duration.ofDays(2));
        final var to = NOW.plus(Duration.ofDays(1));

        // when
        final var violations = violationsOf(command(clientWithPadding(), DESCRIPTION, from, to, NotifyTarget.CAREGIVER));

        // then
        assertThat(violations).containsExactlyInAnyOrder(
                new FieldViolation("categoryId", "Wybrana kategoria nie istnieje lub jest nieaktywna."),
                new FieldViolation("client.districtId", "Wybrana dzielnica nie istnieje."),
                new FieldViolation("notifyTarget", "Powiadamianie opiekuna wymaga zalogowania."),
                new FieldViolation("preferredTo", "Koniec terminu nie może być wcześniej niż jego początek.")
        );
    }

    @Test
    void testCreate_givenPreferredToInThePast_shouldRejectIt() {
        // given
        givenDictionaryEntriesExist();

        // when
        final var violations = violationsOf(command(clientWithPadding(), DESCRIPTION, null, NOW.minusSeconds(60), null));

        // then
        assertThat(violations).containsExactly(
                new FieldViolation("preferredTo", "Koniec terminu nie może być w przeszłości.")
        );
    }

    @Test
    void testCreate_givenBlankRequiredFields_shouldRejectEachOfThem() {
        // given
        givenDictionaryEntriesExist();
        final var blankClient = new ClientCommand("  ", " ", "600123456", "  ", " ", null, "20-001", DISTRICT_ID);

        // when
        final var violations = violationsOf(command(blankClient, "          ", null, null, null));

        // then
        assertThat(violations).containsExactlyInAnyOrder(
                new FieldViolation("description", EMPTY_FIELD),
                new FieldViolation("client.firstName", EMPTY_FIELD),
                new FieldViolation("client.lastName", EMPTY_FIELD),
                new FieldViolation("client.street", EMPTY_FIELD),
                new FieldViolation("client.houseNumber", EMPTY_FIELD)
        );
    }

    @Test
    void testCreate_givenDescriptionShorterThanTenCharactersAfterTrim_shouldRejectIt() {
        // given
        givenDictionaryEntriesExist();

        // when
        final var violations = violationsOf(command(clientWithPadding(), "   Kran    ", null, null, null));

        // then
        assertThat(violations).containsExactly(
                new FieldViolation("description", "Opis musi mieć co najmniej 10 znaków.")
        );
    }

    // listMine / getMine

    @Test
    void testListMine_givenFilterAndPage_shouldQueryAccessibleRequestsOfCurrentAccount() {
        // given
        final var filter = new MyServiceRequestFilter(Set.of(ServiceRequestStatus.NEW));
        given(repository.findAccessible(ACCOUNT_ID, filter, FIRST_PAGE))
                .willReturn(Page.of(List.of(sampleRequest()), FIRST_PAGE, 1));

        // when & then
        assertThat(service.listMine(ACCOUNT_ID, filter, FIRST_PAGE).items()).containsExactly(sampleRequest());
    }

    @Test
    void testGetMine_givenOwnRequest_shouldReturnIt() {
        // given
        given(repository.findByIdAndCreator(REQUEST_ID, ACCOUNT_ID)).willReturn(Optional.of(sampleRequest()));

        // when & then
        assertThat(service.getMine(ACCOUNT_ID, REQUEST_ID)).isEqualTo(sampleRequest());
    }

    @Test
    void testGetMine_givenSomeoneElsesOrMissingRequest_shouldThrowNotFound() {
        // given
        given(repository.findByIdAndCreator(MISSING_ID, ACCOUNT_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getMine(ACCOUNT_ID, MISSING_ID)).isInstanceOf(ServiceRequestNotFoundException.class);
    }

    @Test
    void testListOpen_givenApprovedContractor_shouldPassFilterAndNow() {
        // given
        givenApprovedContractor();
        final var filter = new OpenServiceRequestFilter(Set.of(1L), new PlaceFilter(Set.of(1L), Set.of()), ANY_TIME);
        given(repository.findOpen(filter, NOW, FIRST_PAGE)).willReturn(Page.of(List.of(sampleListing()), FIRST_PAGE, 1));

        // when & then
        assertThat(service.listOpen(ACCOUNT_ID, filter, FIRST_PAGE).items()).containsExactly(sampleListing());
    }

    @Test
    void testGetOpen_givenOpenRequest_shouldReturnIt() {
        // given
        givenApprovedContractor();
        given(repository.findOpenById(REQUEST_ID, NOW)).willReturn(Optional.of(sampleListing()));

        // when & then
        assertThat(service.getOpen(ACCOUNT_ID, REQUEST_ID)).isEqualTo(sampleListing());
    }

    @Test
    void testGetOpen_givenRequestThatIsNotOpen_shouldThrowNotFound() {
        // given
        givenApprovedContractor();
        given(repository.findOpenById(MISSING_ID, NOW)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getOpen(ACCOUNT_ID, MISSING_ID)).isInstanceOf(ServiceRequestNotFoundException.class);
    }

    @Test
    void testListOpen_givenContractorNotApproved_shouldThrowContractorNotApprovedException() {
        // given
        given(contractorPort.isApproved(ACCOUNT_ID)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.listOpen(ACCOUNT_ID, new OpenServiceRequestFilter(Set.of(), NO_PLACE, ANY_TIME), FIRST_PAGE)).isInstanceOf(ContractorNotApprovedException.class);
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testGetOpen_givenContractorNotApproved_shouldThrowContractorNotApprovedException() {
        // given
        given(contractorPort.isApproved(ACCOUNT_ID)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.getOpen(ACCOUNT_ID, REQUEST_ID)).isInstanceOf(ContractorNotApprovedException.class);
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testListAll_givenFilter_shouldPassItThrough() {
        // given
        final var filter = new AdminServiceRequestFilter(
                Set.of(ServiceRequestStatus.NEW), Set.of(), NO_PLACE, ANY_TIME, 3L, null);
        given(repository.findAll(filter, FIRST_PAGE)).willReturn(Page.of(List.of(sampleRequest()), FIRST_PAGE, 1));

        // when & then
        assertThat(service.listAll(filter, FIRST_PAGE).items()).containsExactly(sampleRequest());
    }

    @Test
    void testGet_givenExistingRequest_shouldReturnIt() {
        // given
        given(repository.findById(REQUEST_ID)).willReturn(Optional.of(sampleRequest()));

        // when & then
        assertThat(service.get(REQUEST_ID)).isEqualTo(sampleRequest());
    }

    @Test
    void testGet_givenMissingRequest_shouldThrowNotFound() {
        // given
        given(repository.findById(MISSING_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.get(MISSING_ID)).isInstanceOf(ServiceRequestNotFoundException.class);
    }

    @Test
    void testFindForOffer_givenExistingRequest_shouldDelegateToRepository() {
        // given
        final var view = new ServiceRequestOfferView(REQUEST_ID, ServiceRequestStatus.NEW, EXPIRES_AT, ACCOUNT_ID);
        given(repository.findOfferViewById(REQUEST_ID)).willReturn(Optional.of(view));

        // when & then
        assertThat(service.findForOffer(REQUEST_ID)).contains(view);
        assertThat(view.isOpen(NOW)).isTrue();
    }

    @Test
    void testMarkAccepted_givenOpenRequest_shouldDelegateToRepository() {
        // given
        given(repository.markAccepted(REQUEST_ID, NOW)).willReturn(true);

        // when & then
        assertThat(service.markAccepted(REQUEST_ID, NOW)).isTrue();
    }

    @Test
    void testMarkInProgress_givenAcceptedRequest_shouldMoveFromAccepted() {
        // given
        given(repository.changeStatus(REQUEST_ID, Set.of(ServiceRequestStatus.ACCEPTED), ServiceRequestStatus.IN_PROGRESS, NOW))
                .willReturn(true);

        // when & then
        assertThat(service.markInProgress(REQUEST_ID, NOW)).isTrue();
    }

    @Test
    void testMarkWorkConfirmed_givenAssignedRequest_shouldMoveFromAcceptedOrInProgress() {
        // given
        given(repository.changeStatus(REQUEST_ID, ASSIGNED_STATUSES, ServiceRequestStatus.WORK_CONFIRMED, NOW))
                .willReturn(true);

        // when & then
        assertThat(service.markWorkConfirmed(REQUEST_ID, NOW)).isTrue();
    }

    @Test
    void testMarkUnderReview_givenAssignedRequest_shouldMoveFromAcceptedOrInProgress() {
        // given
        given(repository.changeStatus(REQUEST_ID, ASSIGNED_STATUSES, ServiceRequestStatus.UNDER_REVIEW, NOW))
                .willReturn(true);

        // when & then
        assertThat(service.markUnderReview(REQUEST_ID, NOW)).isTrue();
    }

    @Test
    void testMarkCompleted_givenWorkConfirmedRequest_shouldMoveFromWorkConfirmed() {
        // given
        given(repository.changeStatus(REQUEST_ID, Set.of(ServiceRequestStatus.WORK_CONFIRMED), ServiceRequestStatus.COMPLETED, NOW))
                .willReturn(true);

        // when & then
        assertThat(service.markCompleted(REQUEST_ID, NOW)).isTrue();
    }

    @Test
    void testMarkDisputed_givenWorkConfirmedRequest_shouldMoveFromWorkConfirmed() {
        // given
        given(repository.changeStatus(REQUEST_ID, Set.of(ServiceRequestStatus.WORK_CONFIRMED), ServiceRequestStatus.DISPUTED, NOW))
                .willReturn(false);

        // when & then
        assertThat(service.markDisputed(REQUEST_ID, NOW)).isFalse();
    }

    @Test
    void testResolveDispute_givenUpheld_shouldMoveFromDisputedToResolved() {
        // given
        given(repository.changeStatus(REQUEST_ID, Set.of(ServiceRequestStatus.DISPUTED), ServiceRequestStatus.RESOLVED, NOW))
                .willReturn(true);

        // when & then
        assertThat(service.resolveDispute(REQUEST_ID, true, NOW)).isTrue();
    }

    @Test
    void testResolveDispute_givenRejected_shouldMoveFromDisputedToCompleted() {
        // given
        given(repository.changeStatus(REQUEST_ID, Set.of(ServiceRequestStatus.DISPUTED), ServiceRequestStatus.COMPLETED, NOW))
                .willReturn(true);

        // when & then
        assertThat(service.resolveDispute(REQUEST_ID, false, NOW)).isTrue();
    }

    @Test
    void testReopen_givenAssignedRequest_shouldPassExpiryExtendedFromNow() {
        // given
        given(repository.reopen(REQUEST_ID, NOW, EXPIRES_AT)).willReturn(true);

        // when & then
        assertThat(service.reopen(REQUEST_ID, NOW)).isTrue();
    }

    @Test
    void testCancelMine_givenOwnOpenRequest_shouldCancelWithTrimmedReasonAndCloseOffers() {
        // given
        final var cancelled = request(ServiceRequestStatus.CANCELLED);
        given(repository.findByIdAndCreator(REQUEST_ID, ACCOUNT_ID)).willReturn(Optional.of(request(ServiceRequestStatus.PRICED)));
        given(repository.cancel(REQUEST_ID, CANCEL_REASON, NOW)).willReturn(true);
        given(repository.findById(REQUEST_ID)).willReturn(Optional.of(cancelled));

        // when
        final var result = service.cancelMine(ACCOUNT_ID, REQUEST_ID, "  " + CANCEL_REASON + "  ");

        // then
        assertThat(result).isEqualTo(cancelled);
        then(eventPublisher).should().publishEvent(new ServiceRequestsClosedEvent(List.of(REQUEST_ID), NOW));
        then(accessLinkPort).should().revokeForRequests(List.of(REQUEST_ID), NOW);
    }

    @Test
    void testCancelMine_givenSomeoneElsesRequest_shouldThrowNotFound() {
        // given
        given(repository.findByIdAndCreator(REQUEST_ID, ACCOUNT_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.cancelMine(ACCOUNT_ID, REQUEST_ID, CANCEL_REASON))
                .isInstanceOf(ServiceRequestNotFoundException.class);
    }

    @Test
    void testCancelMine_givenAcceptedRequest_shouldThrowNotCancellableWithoutChanges() {
        // given
        given(repository.findByIdAndCreator(REQUEST_ID, ACCOUNT_ID)).willReturn(Optional.of(request(ServiceRequestStatus.ACCEPTED)));

        // when & then
        assertThatThrownBy(() -> service.cancelMine(ACCOUNT_ID, REQUEST_ID, CANCEL_REASON))
                .isInstanceOf(ServiceRequestNotCancellableException.class);
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testCancelMine_givenConcurrentChange_shouldThrowNotCancellable() {
        // given
        given(repository.findByIdAndCreator(REQUEST_ID, ACCOUNT_ID)).willReturn(Optional.of(request(ServiceRequestStatus.NEW)));
        given(repository.cancel(REQUEST_ID, CANCEL_REASON, NOW)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.cancelMine(ACCOUNT_ID, REQUEST_ID, CANCEL_REASON))
                .isInstanceOf(ServiceRequestNotCancellableException.class);
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testCancelMine_givenBlankReason_shouldThrowValidationBeforeLookup() {
        // when
        final var thrown = catchThrowableOfType(ServiceRequestValidationException.class,
                () -> service.cancelMine(ACCOUNT_ID, REQUEST_ID, "   "));

        // then
        assertThat(thrown.violations()).containsExactly(new FieldViolation("reason", ServiceRequestService.CANCEL_REASON_BLANK));
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testCancel_givenTooLongReason_shouldThrowValidation() {
        // when
        final var thrown = catchThrowableOfType(ServiceRequestValidationException.class,
                () -> service.cancel(REQUEST_ID, "a".repeat(1001)));

        // then
        assertThat(thrown.violations()).containsExactly(new FieldViolation("reason", ServiceRequestService.CANCEL_REASON_TOO_LONG));
    }

    @Test
    void testCancel_givenAnyOpenRequest_shouldCancelAsStaff() {
        // given
        final var cancelled = request(ServiceRequestStatus.CANCELLED);
        given(repository.findById(REQUEST_ID)).willReturn(Optional.of(request(ServiceRequestStatus.NEW)), Optional.of(cancelled));
        given(repository.cancel(REQUEST_ID, CANCEL_REASON, NOW)).willReturn(true);

        // when & then
        assertThat(service.cancel(REQUEST_ID, CANCEL_REASON)).isEqualTo(cancelled);
        then(eventPublisher).should().publishEvent(new ServiceRequestsClosedEvent(List.of(REQUEST_ID), NOW));
        then(accessLinkPort).should().revokeForRequests(List.of(REQUEST_ID), NOW);
    }

    @Test
    void testExpireOverdue_givenOverdueRequests_shouldCloseTheirOffers() {
        // given
        given(repository.expireOverdue(NOW)).willReturn(List.of(REQUEST_ID, MISSING_ID));

        // when
        final var expired = service.expireOverdue();

        // then
        assertThat(expired).isEqualTo(2);
        then(eventPublisher).should().publishEvent(new ServiceRequestsClosedEvent(List.of(REQUEST_ID, MISSING_ID), NOW));
        then(accessLinkPort).should().revokeForRequests(List.of(REQUEST_ID, MISSING_ID), NOW);
    }

    @Test
    void testExpireOverdue_givenNothingOverdue_shouldNotPublishEvent() {
        // given
        given(repository.expireOverdue(NOW)).willReturn(List.of());

        // when
        final var expired = service.expireOverdue();

        // then
        assertThat(expired).isZero();
        then(eventPublisher).shouldHaveNoInteractions();
    }

    private void givenApprovedContractor() {
        given(contractorPort.isApproved(ACCOUNT_ID)).willReturn(true);
    }

    private void givenDictionaryEntriesExist() {
        given(dictionaryPort.findActiveCategory(CATEGORY_ID)).willReturn(Optional.of(new ServiceCategory(CATEGORY_ID, CATEGORY_NAME)));
        given(dictionaryPort.districtExists(DISTRICT_ID)).willReturn(true);
    }

    private void givenNewClientAndConsentStored() {
        given(repository.createClient(any())).willReturn(CLIENT_ID);
        given(consentPort.recordDataProcessing(nullable(Long.class), eq(CLIENT_ID), eq(NOW))).willReturn(CONSENT_ID);
    }

    /** No estimate from the model, and the repository returns the saved request. */
    private void givenStoredRequest() {
        given(priceEstimator.estimate(any(), any())).willReturn(Optional.empty());
        given(repository.create(any())).willReturn(sampleRequest());
    }

    private static ClientCommand clientWithPadding() {
        return new ClientCommand(" Janina ", " Nowak ", "600123456", " ul. Lipowa ", " 12A ", " ", "20-001", DISTRICT_ID);
    }

    private static CreateServiceRequestCommand command(
            final ClientCommand client,
            final String description,
            final @Nullable Instant preferredFrom,
            final @Nullable Instant preferredTo,
            final @Nullable NotifyTarget notifyTarget
    ) {
        return new CreateServiceRequestCommand(
                null, client, CATEGORY_ID, description, preferredFrom, preferredTo, notifyTarget, true);
    }

    private static CreateServiceRequestCommand validCommand() {
        return command(clientWithPadding(), DESCRIPTION, null, null, null);
    }

    private static ServiceRequest sampleRequest() {
        return new ServiceRequest(
                REQUEST_ID, 15L, ServiceRequestStatus.NEW, RequestChannel.WEB_FORM, CATEGORY_ID, DESCRIPTION, null, null,
                NotifyTarget.CLIENT,
                new ServiceRequestClient("Janina", "Nowak", "+48600123456", "ul. Lipowa", "12A", null, "20-001", DISTRICT_ID),
                null, null, null, EXPIRES_AT, null, null, NOW, NOW
        );
    }

    private static ServiceRequest request(final ServiceRequestStatus status) {
        return new ServiceRequest(
                REQUEST_ID, 15L, status, RequestChannel.WEB_FORM, CATEGORY_ID, DESCRIPTION, null, null,
                NotifyTarget.CLIENT,
                new ServiceRequestClient("Janina", "Nowak", "+48600123456", "ul. Lipowa", "12A", null, "20-001", DISTRICT_ID),
                null, null, null, EXPIRES_AT, ACCOUNT_ID, status == ServiceRequestStatus.CANCELLED ? CANCEL_REASON : null, NOW, NOW
        );
    }

    private static ServiceRequestListing sampleListing() {
        return new ServiceRequestListing(
                REQUEST_ID, ServiceRequestStatus.NEW, CATEGORY_ID, DESCRIPTION, null, null, DISTRICT_ID,
                null, null, EXPIRES_AT, NOW
        );
    }

    private NewServiceRequest savedRequest() {
        final var captor = ArgumentCaptor.forClass(NewServiceRequest.class);
        then(repository).should().create(captor.capture());
        return captor.getValue();
    }

    private List<FieldViolation> violationsOf(final CreateServiceRequestCommand command) {
        final var exception = catchThrowableOfType(ServiceRequestValidationException.class, () -> service.create(null, command));
        assertThat(exception).isNotNull();
        then(repository).should(never()).create(any());
        then(priceEstimator).shouldHaveNoInteractions();
        return exception.violations();
    }
}
