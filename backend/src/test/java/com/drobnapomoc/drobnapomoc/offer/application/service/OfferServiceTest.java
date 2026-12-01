package com.drobnapomoc.drobnapomoc.offer.application.service;

import com.drobnapomoc.drobnapomoc.offer.application.command.SubmitOfferCommand;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferAccessLinkPort;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferContractorPort;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferLinkGrant;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferRepository;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferServiceRequest;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferServiceRequestPort;
import com.drobnapomoc.drobnapomoc.offer.domain.NewOffer;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferContractor;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.offer.domain.event.OfferAcceptedEvent;
import com.drobnapomoc.drobnapomoc.offer.domain.event.OfferSubmittedEvent;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ActiveOfferAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotFoundException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotSubmittedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferValidationException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OwnServiceRequestOfferException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ServiceRequestNotOpenException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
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
import org.springframework.context.ApplicationEventPublisher;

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
class OfferServiceTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final Instant NOW = Instant.parse("2026-11-28T12:00:00Z");
    private static final Instant FUTURE_START = Instant.parse("2026-12-01T10:00:00Z");
    private static final long REQUEST_ID = 1024L;
    private static final long OFFER_ID = 512L;
    private static final long CLIENT_ID = 10L;
    private static final long OTHER_USER_ID = 99L;
    private static final long CONTRACTOR_ID = 42L;
    private static final long TOKEN_ID = 7L;
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";

    @Mock
    private OfferRepository repository;

    @Mock
    private OfferServiceRequestPort serviceRequestPort;

    @Mock
    private OfferContractorPort contractorPort;

    @Mock
    private OfferAccessLinkPort accessLinkPort;

    @Mock
    private CurrentUserProvider currentUserProvider;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private OfferService service;

    @BeforeEach
    void setUp() {
        service = new OfferService(
                repository,
                serviceRequestPort,
                contractorPort,
                accessLinkPort,
                currentUserProvider,
                eventPublisher,
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    private static CurrentUser user(final long id, final AccountRole role) {
        return new CurrentUser(id, "user" + id + "@example.com", Set.of(role));
    }

    private static Offer sampleOffer(final OfferStatus status) {
        final var decidedAt = status == OfferStatus.SUBMITTED ? null : NOW;
        final var channel = status == OfferStatus.ACCEPTED ? DecisionChannel.APP : null;
        return new Offer(
                OFFER_ID,
                REQUEST_ID,
                new OfferContractor(CONTRACTOR_ID, "Czesław", "Fachowiec"),
                12000L,
                FUTURE_START,
                60,
                "Mogę przyjechać",
                status,
                NOW,
                decidedAt,
                channel
        );
    }

    @Test
    void testSubmit_givenValidOffer_shouldNormalizeMessageAndCreateOffer(final SoftAssertions softly) {
        // given
        final var command = new SubmitOfferCommand(REQUEST_ID, 12000L, FUTURE_START, 60, "  Mogę przyjechać  ");
        final var saved = sampleOffer(OfferStatus.SUBMITTED);
        final var captor = ArgumentCaptor.forClass(NewOffer.class);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(contractorPort.isApproved(CONTRACTOR_ID)).willReturn(true);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(repository.hasSubmittedOffer(REQUEST_ID, CONTRACTOR_ID)).willReturn(false);
        given(repository.create(captor.capture())).willReturn(saved);

        // when
        final var result = service.submit(command);

        // then
        softly.assertThat(result).isEqualTo(saved);
        softly.assertThat(captor.getValue().message()).isEqualTo("Mogę przyjechać");
        softly.assertThat(captor.getValue().contractorId()).isEqualTo(CONTRACTOR_ID);
        then(eventPublisher).should().publishEvent(
                new OfferSubmittedEvent(saved.id(), saved.serviceRequestId(), saved.submittedAt()));
    }

    @Test
    void testSubmit_givenBlankOptionalMessage_shouldStoreNullMessage() {
        // given
        final var command = new SubmitOfferCommand(REQUEST_ID, 12000L, FUTURE_START, null, "   ");
        final var captor = ArgumentCaptor.forClass(NewOffer.class);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(contractorPort.isApproved(CONTRACTOR_ID)).willReturn(true);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, null)));
        given(repository.hasSubmittedOffer(REQUEST_ID, CONTRACTOR_ID)).willReturn(false);
        given(repository.create(captor.capture())).willReturn(sampleOffer(OfferStatus.SUBMITTED));

        // when
        service.submit(command);

        // then
        assertThat(captor.getValue().message()).isNull();
    }

    @Test
    void testSubmit_givenInvalidFields_shouldThrowOfferValidationExceptionWithAllViolations() {
        // given
        final var tooLongMessage = "a".repeat(1001);
        final var command = new SubmitOfferCommand(REQUEST_ID, 0L, NOW.minusSeconds(60), 1500, tooLongMessage);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));

        // when & then
        assertThatThrownBy(() -> service.submit(command))
                .isInstanceOfSatisfying(OfferValidationException.class, ex ->
                        assertThat(ex.violations()).containsExactlyInAnyOrder(
                                new FieldViolation("priceMinor", OfferService.PRICE_NOT_POSITIVE),
                                new FieldViolation("proposedStart", OfferService.START_IN_PAST),
                                new FieldViolation("estimatedDurationMinutes", OfferService.DURATION_OUT_OF_RANGE),
                                new FieldViolation("message", OfferService.MESSAGE_TOO_LONG)
                        )
                );
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testSubmit_givenUnapprovedContractor_shouldThrowContractorNotApprovedException() {
        // given
        final var command = new SubmitOfferCommand(REQUEST_ID, 12000L, FUTURE_START, 60, null);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(contractorPort.isApproved(CONTRACTOR_ID)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.submit(command))
                .isInstanceOf(ContractorNotApprovedException.class);
        then(serviceRequestPort).shouldHaveNoInteractions();
    }

    @Test
    void testSubmit_givenMissingServiceRequest_shouldThrowOfferNotFoundException() {
        // given
        final var command = new SubmitOfferCommand(REQUEST_ID, 12000L, FUTURE_START, 60, null);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(contractorPort.isApproved(CONTRACTOR_ID)).willReturn(true);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.submit(command))
                .isInstanceOf(OfferNotFoundException.class);
    }

    @Test
    void testSubmit_givenOwnServiceRequest_shouldThrowOwnServiceRequestOfferException() {
        // given
        final var command = new SubmitOfferCommand(REQUEST_ID, 12000L, FUTURE_START, 60, null);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(contractorPort.isApproved(CONTRACTOR_ID)).willReturn(true);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CONTRACTOR_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, CONTRACTOR_ID)).willReturn(true);

        // when & then
        assertThatThrownBy(() -> service.submit(command))
                .isInstanceOf(OwnServiceRequestOfferException.class);
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testSubmit_givenClosedServiceRequest_shouldThrowServiceRequestNotOpenException() {
        // given
        final var command = new SubmitOfferCommand(REQUEST_ID, 12000L, FUTURE_START, 60, null);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(contractorPort.isApproved(CONTRACTOR_ID)).willReturn(true);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, false, CLIENT_ID)));

        // when & then
        assertThatThrownBy(() -> service.submit(command))
                .isInstanceOf(ServiceRequestNotOpenException.class);
    }

    @Test
    void testSubmit_givenExistingActiveOffer_shouldThrowActiveOfferAlreadyExistsException() {
        // given
        final var command = new SubmitOfferCommand(REQUEST_ID, 12000L, FUTURE_START, 60, null);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(contractorPort.isApproved(CONTRACTOR_ID)).willReturn(true);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(repository.hasSubmittedOffer(REQUEST_ID, CONTRACTOR_ID)).willReturn(true);

        // when & then
        assertThatThrownBy(() -> service.submit(command))
                .isInstanceOf(ActiveOfferAlreadyExistsException.class);
        then(repository).should(never()).create(any());
    }

    @Test
    void testListMine_givenStatusFilter_shouldDelegateToRepository() {
        // given
        final var offer = sampleOffer(OfferStatus.SUBMITTED);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(repository.findByContractor(CONTRACTOR_ID, OfferStatus.SUBMITTED, FIRST_PAGE)).willReturn(Page.of(List.of(offer), FIRST_PAGE, 1));

        // when
        final var result = service.listMine(OfferStatus.SUBMITTED, FIRST_PAGE);

        // then
        assertThat(result.items()).containsExactly(offer);
    }

    @Test
    void testGetMine_givenOwnOffer_shouldReturnOffer() {
        // given
        final var offer = sampleOffer(OfferStatus.SUBMITTED);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(repository.findByIdAndContractor(OFFER_ID, CONTRACTOR_ID)).willReturn(Optional.of(offer));

        // when & then
        assertThat(service.getMine(OFFER_ID)).isEqualTo(offer);
    }

    @Test
    void testGetMine_givenMissingOrForeignOffer_shouldThrowOfferNotFoundException() {
        // given
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(repository.findByIdAndContractor(OFFER_ID, CONTRACTOR_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getMine(OFFER_ID))
                .isInstanceOf(OfferNotFoundException.class);
    }

    @Test
    void testWithdraw_givenSubmittedOffer_shouldWithdrawAndReturnUpdatedOffer() {
        // given
        final var submitted = sampleOffer(OfferStatus.SUBMITTED);
        final var withdrawn = sampleOffer(OfferStatus.WITHDRAWN);
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(repository.findByIdAndContractor(OFFER_ID, CONTRACTOR_ID)).willReturn(Optional.of(submitted));
        given(repository.withdraw(OFFER_ID, NOW)).willReturn(true);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(withdrawn));

        // when
        final var result = service.withdraw(OFFER_ID);

        // then
        assertThat(result).isEqualTo(withdrawn);
    }

    @Test
    void testWithdraw_givenNonSubmittedOffer_shouldThrowOfferNotSubmittedException() {
        // given
        given(currentUserProvider.require()).willReturn(user(CONTRACTOR_ID, AccountRole.CONTRACTOR));
        given(repository.findByIdAndContractor(OFFER_ID, CONTRACTOR_ID))
                .willReturn(Optional.of(sampleOffer(OfferStatus.REJECTED)));

        // when & then
        assertThatThrownBy(() -> service.withdraw(OFFER_ID))
                .isInstanceOf(OfferNotSubmittedException.class);
        then(repository).should(never()).withdraw(OFFER_ID, NOW);
    }

    @Test
    void testListForMyServiceRequest_givenOwnedRequest_shouldReturnOffers() {
        // given
        final var offer = sampleOffer(OfferStatus.SUBMITTED);
        given(currentUserProvider.require()).willReturn(user(CLIENT_ID, AccountRole.CLIENT));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, CLIENT_ID)).willReturn(true);
        given(repository.findByRequest(REQUEST_ID)).willReturn(List.of(offer));

        // when & then
        assertThat(service.listForMyServiceRequest(REQUEST_ID)).containsExactly(offer);
    }

    @Test
    void testListForMyServiceRequest_givenSomeoneElsesRequest_shouldThrowOfferNotFoundException() {
        // given
        given(currentUserProvider.require()).willReturn(user(OTHER_USER_ID, AccountRole.CLIENT));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, OTHER_USER_ID)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.listForMyServiceRequest(REQUEST_ID))
                .isInstanceOf(OfferNotFoundException.class);
    }

    @Test
    void testGetForMyServiceRequest_givenOwnedRequestAndMatchingOffer_shouldReturnOffer() {
        // given
        final var offer = sampleOffer(OfferStatus.SUBMITTED);
        given(currentUserProvider.require()).willReturn(user(CLIENT_ID, AccountRole.CLIENT));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, CLIENT_ID)).willReturn(true);
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.of(offer));

        // when & then
        assertThat(service.getForMyServiceRequest(REQUEST_ID, OFFER_ID)).isEqualTo(offer);
    }

    @Test
    void testAccept_givenOwnedOpenRequestAndSubmittedOffer_shouldAcceptViaAppAndRejectOthers() {
        // given
        final var submitted = sampleOffer(OfferStatus.SUBMITTED);
        final var accepted = sampleOffer(OfferStatus.ACCEPTED);
        given(currentUserProvider.require()).willReturn(user(CLIENT_ID, AccountRole.CLIENT));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, CLIENT_ID)).willReturn(true);
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.of(submitted));
        given(serviceRequestPort.markAccepted(REQUEST_ID, NOW)).willReturn(true);
        given(repository.accept(OFFER_ID, NOW, DecisionChannel.APP)).willReturn(true);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(accepted));

        // when
        final var result = service.accept(REQUEST_ID, OFFER_ID);

        // then
        assertThat(result).isEqualTo(accepted);
        then(repository).should().rejectOtherSubmitted(REQUEST_ID, OFFER_ID, NOW);
        then(eventPublisher).should().publishEvent(expectedAcceptedEvent());
    }

    @Test
    void testListForLink_givenOffers_shouldReturnOnlySubmitted() {
        // given
        given(accessLinkPort.verifyReviewOffers(TOKEN)).willReturn(new OfferLinkGrant(TOKEN_ID, REQUEST_ID));
        given(repository.findByRequest(REQUEST_ID))
                .willReturn(List.of(sampleOffer(OfferStatus.SUBMITTED), sampleOffer(OfferStatus.REJECTED)));

        // when
        final var result = service.listForLink(TOKEN);

        // then
        assertThat(result).containsExactly(sampleOffer(OfferStatus.SUBMITTED));
    }

    @Test
    void testAcceptThroughLink_givenSubmittedOffer_shouldAcceptViaLinkAndMarkTokenUsed() {
        // given
        final var accepted = sampleOffer(OfferStatus.ACCEPTED);
        given(accessLinkPort.verifyReviewOffers(TOKEN)).willReturn(new OfferLinkGrant(TOKEN_ID, REQUEST_ID));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, null)));
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.of(sampleOffer(OfferStatus.SUBMITTED)));
        given(serviceRequestPort.markAccepted(REQUEST_ID, NOW)).willReturn(true);
        given(repository.accept(OFFER_ID, NOW, DecisionChannel.LINK)).willReturn(true);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(accepted));

        // when
        final var result = service.acceptThroughLink(TOKEN, OFFER_ID);

        // then
        assertThat(result).isEqualTo(accepted);
        then(accessLinkPort).should().markUsed(TOKEN_ID);
        then(eventPublisher).should().publishEvent(expectedAcceptedEvent());
        then(currentUserProvider).shouldHaveNoInteractions();
    }

    @Test
    void testAcceptThroughLink_givenOfferOfOtherRequest_shouldThrowNotFoundAndNotMarkUsed() {
        // given
        given(accessLinkPort.verifyReviewOffers(TOKEN)).willReturn(new OfferLinkGrant(TOKEN_ID, REQUEST_ID));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, null)));
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.acceptThroughLink(TOKEN, OFFER_ID))
                .isInstanceOf(OfferNotFoundException.class);
        then(accessLinkPort).should(never()).markUsed(TOKEN_ID);
    }

    @Test
    void testRejectThroughLink_givenSubmittedOffer_shouldRejectViaLinkAndKeepTokenUsable() {
        // given
        final var rejected = sampleOffer(OfferStatus.REJECTED);
        given(accessLinkPort.verifyReviewOffers(TOKEN)).willReturn(new OfferLinkGrant(TOKEN_ID, REQUEST_ID));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, null)));
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.of(sampleOffer(OfferStatus.SUBMITTED)));
        given(repository.reject(OFFER_ID, NOW, DecisionChannel.LINK)).willReturn(true);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(rejected));

        // when
        final var result = service.rejectThroughLink(TOKEN, OFFER_ID);

        // then
        assertThat(result).isEqualTo(rejected);
        then(accessLinkPort).should(never()).markUsed(TOKEN_ID);
    }

    @Test
    void testAccept_givenClosedRequest_shouldThrowServiceRequestNotOpenException() {
        // given
        given(currentUserProvider.require()).willReturn(user(CLIENT_ID, AccountRole.CLIENT));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, false, CLIENT_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, CLIENT_ID)).willReturn(true);
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID))
                .willReturn(Optional.of(sampleOffer(OfferStatus.SUBMITTED)));

        // when & then
        assertThatThrownBy(() -> service.accept(REQUEST_ID, OFFER_ID))
                .isInstanceOf(ServiceRequestNotOpenException.class);
        then(repository).should(never()).accept(OFFER_ID, NOW, DecisionChannel.APP);
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testAccept_givenNonSubmittedOffer_shouldThrowOfferNotSubmittedException() {
        // given
        given(currentUserProvider.require()).willReturn(user(CLIENT_ID, AccountRole.CLIENT));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, CLIENT_ID)).willReturn(true);
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID))
                .willReturn(Optional.of(sampleOffer(OfferStatus.WITHDRAWN)));

        // when & then
        assertThatThrownBy(() -> service.accept(REQUEST_ID, OFFER_ID))
                .isInstanceOf(OfferNotSubmittedException.class);
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testReject_givenOwnedRequestAndSubmittedOffer_shouldRejectViaApp() {
        // given
        final var submitted = sampleOffer(OfferStatus.SUBMITTED);
        final var rejected = sampleOffer(OfferStatus.REJECTED);
        given(currentUserProvider.require()).willReturn(user(CLIENT_ID, AccountRole.CLIENT));
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(serviceRequestPort.canManageRequest(REQUEST_ID, CLIENT_ID)).willReturn(true);
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.of(submitted));
        given(repository.reject(OFFER_ID, NOW, DecisionChannel.APP)).willReturn(true);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(rejected));

        // when
        final var result = service.reject(REQUEST_ID, OFFER_ID);

        // then
        assertThat(result).isEqualTo(rejected);
        then(serviceRequestPort).should(never()).markAccepted(REQUEST_ID, NOW);
    }

    @Test
    void testAdminAccept_givenOpenRequestAndSubmittedOffer_shouldAcceptViaConsultant() {
        // given
        final var submitted = sampleOffer(OfferStatus.SUBMITTED);
        final var accepted = sampleOffer(OfferStatus.ACCEPTED);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, null)));
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.of(submitted));
        given(serviceRequestPort.markAccepted(REQUEST_ID, NOW)).willReturn(true);
        given(repository.accept(OFFER_ID, NOW, DecisionChannel.CONSULTANT)).willReturn(true);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(accepted));

        // when
        final var result = service.adminAccept(REQUEST_ID, OFFER_ID);

        // then
        assertThat(result).isEqualTo(accepted);
        then(repository).should().rejectOtherSubmitted(REQUEST_ID, OFFER_ID, NOW);
        then(eventPublisher).should().publishEvent(expectedAcceptedEvent());
    }

    @Test
    void testAdminReject_givenSubmittedOffer_shouldRejectViaConsultant() {
        // given
        final var submitted = sampleOffer(OfferStatus.SUBMITTED);
        final var rejected = sampleOffer(OfferStatus.REJECTED);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, null)));
        given(repository.findByIdAndRequest(OFFER_ID, REQUEST_ID)).willReturn(Optional.of(submitted));
        given(repository.reject(OFFER_ID, NOW, DecisionChannel.CONSULTANT)).willReturn(true);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(rejected));

        // when
        final var result = service.adminReject(REQUEST_ID, OFFER_ID);

        // then
        assertThat(result).isEqualTo(rejected);
    }

    @Test
    void testListForServiceRequest_givenExistingRequest_shouldReturnOffers() {
        // given
        final var offer = sampleOffer(OfferStatus.SUBMITTED);
        given(serviceRequestPort.findRequest(REQUEST_ID, NOW))
                .willReturn(Optional.of(new OfferServiceRequest(REQUEST_ID, true, CLIENT_ID)));
        given(repository.findByRequest(REQUEST_ID)).willReturn(List.of(offer));

        // when & then
        assertThat(service.listForServiceRequest(REQUEST_ID)).containsExactly(offer);
    }

    @Test
    void testGet_givenExistingOffer_shouldReturnOffer() {
        // given
        final var offer = sampleOffer(OfferStatus.SUBMITTED);
        given(repository.findById(OFFER_ID)).willReturn(Optional.of(offer));

        // when & then
        assertThat(service.get(OFFER_ID)).isEqualTo(offer);
    }

    @Test
    void testGet_givenMissingOffer_shouldThrowOfferNotFoundException() {
        // given
        given(repository.findById(OFFER_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.get(OFFER_ID))
                .isInstanceOf(OfferNotFoundException.class);
    }

    @Test
    void testCancelAccepted_givenAcceptedOffer_shouldDelegateToRepository() {
        // given
        given(repository.cancelAccepted(OFFER_ID, NOW)).willReturn(true);

        // when & then
        assertThat(service.cancelAccepted(OFFER_ID, NOW)).isTrue();
    }

    @Test
    void testCancelSubmittedForRequests_givenClosedRequests_shouldDelegateToRepository() {
        // given
        given(repository.cancelSubmittedForRequests(List.of(REQUEST_ID), NOW)).willReturn(2);

        // when & then
        assertThat(service.cancelSubmittedForRequests(List.of(REQUEST_ID), NOW)).isEqualTo(2);
    }

    private static OfferAcceptedEvent expectedAcceptedEvent() {
        return new OfferAcceptedEvent(OFFER_ID, REQUEST_ID, CONTRACTOR_ID, 12000L, FUTURE_START, NOW);
    }
}
