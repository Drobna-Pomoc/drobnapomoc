package com.drobnapomoc.drobnapomoc.assignment.application.service;

import com.drobnapomoc.drobnapomoc.assignment.application.command.CreateAssignmentCommand;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentAccessLinkPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentLinkGrant;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentOfferPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentRepository;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentServiceRequestPort;
import com.drobnapomoc.drobnapomoc.assignment.application.port.out.VisitCodeGenerator;
import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.NewAssignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.AssignmentCreatedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.QualityRejectedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.WorkConfirmedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.event.WorkFinishedEvent;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentNotFoundException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.ASSIGNMENT_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.CONTRACTOR_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.OFFER_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.PRICE_MINOR;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.REQUEST_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.SCHEDULED_START;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.VISIT_CODE;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.assignment;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.finishedAssignment;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class AssignmentServiceTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final Instant NOW = Instant.parse("2026-12-02T12:00:00Z");
    private static final long CREATOR_ID = 10L;
    private static final long CONSULTANT_ID = 6L;
    private static final String REASON = "Senior zrezygnował z usługi.";
    private static final String COMPLAINT_DESCRIPTION = "Kran nadal kapie po naprawie.";
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final long TOKEN_ID = 7L;
    private static final AssignmentLinkGrant CONFIRM_GRANT = new AssignmentLinkGrant(TOKEN_ID, REQUEST_ID, ASSIGNMENT_ID);
    private static final Set<AssignmentStatus> PARTICIPANT_CANCELLABLE =
            Set.of(AssignmentStatus.ASSIGNED, AssignmentStatus.IN_PROGRESS);
    private static final Set<AssignmentStatus> CONSULTANT_CANCELLABLE =
            Set.of(AssignmentStatus.ASSIGNED, AssignmentStatus.IN_PROGRESS, AssignmentStatus.UNDER_REVIEW);

    @Mock
    private AssignmentRepository repository;

    @Mock
    private AssignmentServiceRequestPort serviceRequestPort;

    @Mock
    private AssignmentOfferPort offerPort;

    @Mock
    private AssignmentAccessLinkPort accessLinkPort;

    @Mock
    private VisitCodeGenerator visitCodeGenerator;


    @Mock
    private ApplicationEventPublisher eventPublisher;

    private AssignmentService service;

    @BeforeEach
    void setUp() {
        service = new AssignmentService(
                repository,
                serviceRequestPort,
                offerPort,
                accessLinkPort,
                visitCodeGenerator,
                eventPublisher,
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    @Test
    void testCreate_givenCommand_shouldStoreAssignmentWithGeneratedVisitCode() {
        // given
        final var created = assignment(AssignmentStatus.ASSIGNED);
        final var acceptedAt = Instant.parse("2026-11-28T12:00:00Z");
        given(visitCodeGenerator.generate()).willReturn(VISIT_CODE);
        given(repository.create(new NewAssignment(
                REQUEST_ID, OFFER_ID, CONTRACTOR_ID, SCHEDULED_START, PRICE_MINOR, VISIT_CODE, acceptedAt)))
                .willReturn(created);

        // when
        final var result = service.create(new CreateAssignmentCommand(
                OFFER_ID, REQUEST_ID, CONTRACTOR_ID, PRICE_MINOR, SCHEDULED_START, acceptedAt));

        // then
        assertThat(result).isEqualTo(created);
        then(eventPublisher).should().publishEvent(new AssignmentCreatedEvent(
                ASSIGNMENT_ID, REQUEST_ID, VISIT_CODE, SCHEDULED_START, created.contractor().firstName()));
    }

    @Test
    void testGetForMyServiceRequest_givenActiveAssignment_shouldReturnIt() {
        // given
        final var active = assignment(AssignmentStatus.ASSIGNED);
        givenCreatorWithAssignment(active);

        // when & then
        assertThat(service.getForMyServiceRequest(CREATOR_ID, REQUEST_ID)).isEqualTo(active);
    }

    @Test
    void testGetForMyServiceRequest_givenNoActiveAssignmentOfCreator_shouldThrowAssignmentNotFoundException() {
        // given
        given(repository.findActiveByRequestAndCreator(REQUEST_ID, CREATOR_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getForMyServiceRequest(CREATOR_ID, REQUEST_ID))
                .isInstanceOf(AssignmentNotFoundException.class);
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenWorkDone_shouldConfirmViaAppAndMarkRequestWorkConfirmed() {
        // given
        final var confirmed = assignment(AssignmentStatus.WORK_CONFIRMED);
        givenCreatorWithAssignment(assignment(AssignmentStatus.IN_PROGRESS));
        given(repository.confirmWork(ASSIGNMENT_ID, true, NOW, DecisionChannel.APP)).willReturn(true);
        given(serviceRequestPort.markWorkConfirmed(REQUEST_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(confirmed));

        // when & then
        assertThat(service.confirmWorkOnMyServiceRequest(CREATOR_ID, REQUEST_ID, true)).isEqualTo(confirmed);
        then(eventPublisher).should().publishEvent(new WorkConfirmedEvent(ASSIGNMENT_ID, REQUEST_ID, true, NOW));
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenWorkNotDone_shouldMarkRequestUnderReview() {
        // given
        final var underReview = assignment(AssignmentStatus.UNDER_REVIEW);
        givenCreatorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.confirmWork(ASSIGNMENT_ID, false, NOW, DecisionChannel.APP)).willReturn(true);
        given(serviceRequestPort.markUnderReview(REQUEST_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(underReview));

        // when & then
        assertThat(service.confirmWorkOnMyServiceRequest(CREATOR_ID, REQUEST_ID, false)).isEqualTo(underReview);
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenAlreadyConfirmed_shouldThrowConflictWithoutUpdate() {
        // given
        givenCreatorWithAssignment(assignment(AssignmentStatus.WORK_CONFIRMED));

        // when
        final var thrown = catchThrowableOfType(AssignmentStateConflictException.class,
                () -> service.confirmWorkOnMyServiceRequest(CREATOR_ID, REQUEST_ID, true));

        // then
        assertThat(thrown).hasMessage(AssignmentStateConflictException.WORK_CONFIRMATION_NOT_ALLOWED);
        then(serviceRequestPort).shouldHaveNoInteractions();
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenConcurrentChange_shouldThrowConflict() {
        // given
        givenCreatorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.confirmWork(ASSIGNMENT_ID, true, NOW, DecisionChannel.APP)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.confirmWorkOnMyServiceRequest(CREATOR_ID, REQUEST_ID, true))
                .isInstanceOf(AssignmentStateConflictException.class);
        then(serviceRequestPort).shouldHaveNoInteractions();
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenRequestInUnexpectedStatus_shouldThrowConflict() {
        // given
        givenCreatorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.confirmWork(ASSIGNMENT_ID, true, NOW, DecisionChannel.APP)).willReturn(true);
        given(serviceRequestPort.markWorkConfirmed(REQUEST_ID, NOW)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.confirmWorkOnMyServiceRequest(CREATOR_ID, REQUEST_ID, true))
                .isInstanceOf(AssignmentStateConflictException.class);
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenQualityOk_shouldCompleteRequestWithoutEvent() {
        // given
        final var completed = assignment(AssignmentStatus.COMPLETED);
        givenCreatorWithAssignment(assignment(AssignmentStatus.WORK_CONFIRMED));
        given(repository.confirmQuality(ASSIGNMENT_ID, true, NOW, DecisionChannel.APP)).willReturn(true);
        given(serviceRequestPort.markCompleted(REQUEST_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(completed));

        // when & then
        assertThat(service.confirmQualityOnMyServiceRequest(CREATOR_ID, REQUEST_ID, true, null)).isEqualTo(completed);
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenQualityNotOkWithDescription_shouldMarkDisputedAndPublishEvent() {
        // given
        final var disputed = assignment(AssignmentStatus.DISPUTED);
        givenCreatorWithAssignment(assignment(AssignmentStatus.WORK_CONFIRMED));
        given(repository.confirmQuality(ASSIGNMENT_ID, false, NOW, DecisionChannel.APP)).willReturn(true);
        given(serviceRequestPort.markDisputed(REQUEST_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(disputed));

        // when
        final var result = service.confirmQualityOnMyServiceRequest(CREATOR_ID, 
                REQUEST_ID, false, "  " + COMPLAINT_DESCRIPTION + "  ");

        // then
        assertThat(result).isEqualTo(disputed);
        then(eventPublisher).should().publishEvent(new QualityRejectedEvent(
                ASSIGNMENT_ID, REQUEST_ID, CREATOR_ID, COMPLAINT_DESCRIPTION, NOW));
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenQualityNotOkAndNullDescription_shouldThrowValidationBeforeLookup() {
        // when & then
        assertThatThrownBy(() -> service.confirmQualityOnMyServiceRequest(CREATOR_ID, REQUEST_ID, false, null))
                .isInstanceOfSatisfying(AssignmentValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation(
                                "complaintDescription", AssignmentService.COMPLAINT_DESCRIPTION_BLANK)));
        then(repository).shouldHaveNoInteractions();
        then(eventPublisher).shouldHaveNoInteractions();
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenQualityNotOkAndBlankDescription_shouldThrowValidation() {
        // when & then
        assertThatThrownBy(() -> service.confirmQualityOnMyServiceRequest(CREATOR_ID, REQUEST_ID, false, "   "))
                .isInstanceOfSatisfying(AssignmentValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation(
                                "complaintDescription", AssignmentService.COMPLAINT_DESCRIPTION_BLANK)));
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenQualityNotOkAndTooLongDescription_shouldThrowValidation() {
        // when & then
        assertThatThrownBy(() -> service.confirmQualityOnMyServiceRequest(CREATOR_ID, REQUEST_ID, false, "a".repeat(2001)))
                .isInstanceOfSatisfying(AssignmentValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation(
                                "complaintDescription", AssignmentService.COMPLAINT_DESCRIPTION_TOO_LONG)));
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenWorkNotConfirmed_shouldThrowConflict() {
        // given
        givenCreatorWithAssignment(assignment(AssignmentStatus.IN_PROGRESS));

        // when
        final var thrown = catchThrowableOfType(AssignmentStateConflictException.class,
                () -> service.confirmQualityOnMyServiceRequest(CREATOR_ID, REQUEST_ID, true, null));

        // then
        assertThat(thrown).hasMessage(AssignmentStateConflictException.QUALITY_CONFIRMATION_NOT_ALLOWED);
    }

    @Test
    void testCancelForMyServiceRequest_givenAssignedAssignment_shouldCancelOfferAndReopenRequest() {
        // given
        final var cancelled = assignment(AssignmentStatus.CANCELLED);
        givenCreatorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.cancel(ASSIGNMENT_ID, PARTICIPANT_CANCELLABLE, CREATOR_ID, REASON, NOW)).willReturn(true);
        given(offerPort.cancelAccepted(OFFER_ID, NOW)).willReturn(true);
        given(serviceRequestPort.reopen(REQUEST_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(cancelled));

        // when
        final var result = service.cancelForMyServiceRequest(CREATOR_ID, REQUEST_ID, "  " + REASON + "  ");

        // then
        assertThat(result).isEqualTo(cancelled);
    }

    @Test
    void testCancelForMyServiceRequest_givenUnderReview_shouldThrowConflict() {
        // given
        givenCreatorWithAssignment(assignment(AssignmentStatus.UNDER_REVIEW));

        // when
        final var thrown = catchThrowableOfType(AssignmentStateConflictException.class,
                () -> service.cancelForMyServiceRequest(CREATOR_ID, REQUEST_ID, REASON));

        // then
        assertThat(thrown).hasMessage(AssignmentStateConflictException.CANCEL_NOT_ALLOWED);
        then(offerPort).shouldHaveNoInteractions();
    }

    @Test
    void testCancelForMyServiceRequest_givenBlankReason_shouldThrowValidationBeforeLookup() {
        // when
        final var thrown = catchThrowableOfType(AssignmentValidationException.class,
                () -> service.cancelForMyServiceRequest(CREATOR_ID, REQUEST_ID, "   "));

        // then
        assertThat(thrown.violations())
                .containsExactly(new FieldViolation("reason", AssignmentService.REASON_BLANK));
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testCancelMine_givenTooLongReason_shouldThrowValidation() {
        // when
        final var thrown = catchThrowableOfType(AssignmentValidationException.class,
                () -> service.cancelMine(CONTRACTOR_ID, ASSIGNMENT_ID, "a".repeat(1001)));

        // then
        assertThat(thrown.violations())
                .containsExactly(new FieldViolation("reason", AssignmentService.REASON_TOO_LONG));
    }

    @Test
    void testListMine_givenCancelledAndActiveAssignments_shouldHideClientDataOnlyOfCancelled(final SoftAssertions softly) {
        // given
        given(repository.findByContractor(CONTRACTOR_ID, FIRST_PAGE))
                .willReturn(Page.of(List.of(assignment(AssignmentStatus.ASSIGNED), assignment(AssignmentStatus.CANCELLED)), FIRST_PAGE, 2));

        // when
        final var result = service.listMine(CONTRACTOR_ID, FIRST_PAGE).items();

        // then
        softly.assertThat(result.get(0).client()).isNotNull();
        softly.assertThat(result.get(0).visitCode()).isEqualTo(VISIT_CODE);
        softly.assertThat(result.get(1).client()).isNull();
        softly.assertThat(result.get(1).visitCode()).isNull();
    }

    @Test
    void testGetMine_givenSomeoneElsesAssignment_shouldThrowAssignmentNotFoundException() {
        // given
        given(repository.findByIdAndContractor(ASSIGNMENT_ID, CONTRACTOR_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getMine(CONTRACTOR_ID, ASSIGNMENT_ID)).isInstanceOf(AssignmentNotFoundException.class);
    }

    @Test
    void testStart_givenAssignedAssignment_shouldMarkStartedAndRequestInProgress() {
        // given
        final var started = assignment(AssignmentStatus.IN_PROGRESS);
        givenContractorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.markStarted(ASSIGNMENT_ID, NOW)).willReturn(true);
        given(serviceRequestPort.markInProgress(REQUEST_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(started));

        // when & then
        assertThat(service.start(CONTRACTOR_ID, ASSIGNMENT_ID)).isEqualTo(started);
    }

    @Test
    void testStart_givenAlreadyStarted_shouldThrowConflict() {
        // given
        givenContractorWithAssignment(assignment(AssignmentStatus.IN_PROGRESS));

        // when
        final var thrown = catchThrowableOfType(AssignmentStateConflictException.class, () -> service.start(CONTRACTOR_ID, ASSIGNMENT_ID));

        // then
        assertThat(thrown).hasMessage(AssignmentStateConflictException.START_NOT_ALLOWED);
    }

    @Test
    void testFinish_givenAssignedAssignment_shouldMarkFinished() {
        // given
        final var finished = finishedAssignment(AssignmentStatus.ASSIGNED);
        givenContractorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.markFinished(ASSIGNMENT_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(finished));

        // when & then
        assertThat(service.finish(CONTRACTOR_ID, ASSIGNMENT_ID)).isEqualTo(finished);
        then(eventPublisher).should().publishEvent(new WorkFinishedEvent(ASSIGNMENT_ID, REQUEST_ID, NOW));
    }

    @Test
    void testFinish_givenAlreadyFinished_shouldThrowConflict() {
        // given
        givenContractorWithAssignment(finishedAssignment(AssignmentStatus.IN_PROGRESS));

        // when
        final var thrown = catchThrowableOfType(AssignmentStateConflictException.class, () -> service.finish(CONTRACTOR_ID, ASSIGNMENT_ID));

        // then
        assertThat(thrown).hasMessage(AssignmentStateConflictException.FINISH_NOT_ALLOWED);
    }

    @Test
    void testFinish_givenConcurrentChange_shouldThrowConflict() {
        // given
        givenContractorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.markFinished(ASSIGNMENT_ID, NOW)).willReturn(false);

        // when
        final var thrown = catchThrowableOfType(AssignmentStateConflictException.class, () -> service.finish(CONTRACTOR_ID, ASSIGNMENT_ID));

        // then
        assertThat(thrown).hasMessage(AssignmentStateConflictException.FINISH_NOT_ALLOWED);
    }

    @Test
    void testGetForLink_givenTrackingLink_shouldReturnActiveAssignmentOfRequest() {
        // given
        final var active = assignment(AssignmentStatus.ASSIGNED);
        given(accessLinkPort.verifyView(TOKEN)).willReturn(new AssignmentLinkGrant(TOKEN_ID, REQUEST_ID, null));
        given(repository.findActiveByRequest(REQUEST_ID)).willReturn(Optional.of(active));

        // when & then
        assertThat(service.getForLink(TOKEN)).isEqualTo(active);
    }

    @Test
    void testGetForLink_givenTrackingLinkWithoutActiveAssignment_shouldThrowNotFound() {
        // given
        given(accessLinkPort.verifyView(TOKEN)).willReturn(new AssignmentLinkGrant(TOKEN_ID, REQUEST_ID, null));
        given(repository.findActiveByRequest(REQUEST_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getForLink(TOKEN)).isInstanceOf(AssignmentNotFoundException.class);
    }

    @Test
    void testGetForLink_givenConfirmationLink_shouldReturnAssignmentOfThatLink() {
        // given
        final var linked = assignment(AssignmentStatus.WORK_CONFIRMED);
        given(accessLinkPort.verifyView(TOKEN)).willReturn(CONFIRM_GRANT);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(linked));

        // when & then
        assertThat(service.getForLink(TOKEN)).isEqualTo(linked);
    }

    @Test
    void testConfirmWorkThroughLink_givenAssigned_shouldConfirmViaLinkAndMarkUsed() {
        // given
        final var confirmed = assignment(AssignmentStatus.WORK_CONFIRMED);
        given(accessLinkPort.verifyWork(TOKEN)).willReturn(CONFIRM_GRANT);
        given(repository.findById(ASSIGNMENT_ID))
                .willReturn(Optional.of(assignment(AssignmentStatus.ASSIGNED)), Optional.of(confirmed));
        given(repository.confirmWork(ASSIGNMENT_ID, true, NOW, DecisionChannel.LINK)).willReturn(true);
        given(serviceRequestPort.markWorkConfirmed(REQUEST_ID, NOW)).willReturn(true);

        // when
        final var result = service.confirmWorkThroughLink(TOKEN, true);

        // then
        assertThat(result).isEqualTo(confirmed);
        then(accessLinkPort).should().markUsed(TOKEN_ID);
    }

    @Test
    void testConfirmWorkThroughLink_givenAlreadyConfirmed_shouldThrowConflictAndNotMarkUsed() {
        // given
        given(accessLinkPort.verifyWork(TOKEN)).willReturn(CONFIRM_GRANT);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(assignment(AssignmentStatus.WORK_CONFIRMED)));

        // when & then
        assertThatThrownBy(() -> service.confirmWorkThroughLink(TOKEN, true))
                .isInstanceOf(AssignmentStateConflictException.class);
        then(accessLinkPort).should(never()).markUsed(TOKEN_ID);
    }

    @Test
    void testConfirmQualityThroughLink_givenNegative_shouldPublishQualityRejectedWithoutOpener() {
        // given
        final var disputed = assignment(AssignmentStatus.DISPUTED);
        given(accessLinkPort.verifyQuality(TOKEN)).willReturn(CONFIRM_GRANT);
        given(repository.findById(ASSIGNMENT_ID))
                .willReturn(Optional.of(assignment(AssignmentStatus.WORK_CONFIRMED)), Optional.of(disputed));
        given(repository.confirmQuality(ASSIGNMENT_ID, false, NOW, DecisionChannel.LINK)).willReturn(true);
        given(serviceRequestPort.markDisputed(REQUEST_ID, NOW)).willReturn(true);

        // when
        final var result = service.confirmQualityThroughLink(TOKEN, false, COMPLAINT_DESCRIPTION);

        // then
        assertThat(result).isEqualTo(disputed);
        then(eventPublisher).should().publishEvent(new QualityRejectedEvent(
                ASSIGNMENT_ID, REQUEST_ID, null, COMPLAINT_DESCRIPTION, NOW));
        then(accessLinkPort).should().markUsed(TOKEN_ID);
    }

    @Test
    void testConfirmQualityThroughLink_givenNegativeWithoutDescription_shouldThrowValidationBeforeVerifyingLink() {
        // when & then
        assertThatThrownBy(() -> service.confirmQualityThroughLink(TOKEN, false, " "))
                .isInstanceOf(AssignmentValidationException.class);
        then(accessLinkPort).shouldHaveNoInteractions();
    }

    @Test
    void testCancelMine_givenAssignedAssignment_shouldReturnViewWithoutClientData(final SoftAssertions softly) {
        // given
        givenContractorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.cancel(ASSIGNMENT_ID, PARTICIPANT_CANCELLABLE, CONTRACTOR_ID, REASON, NOW)).willReturn(true);
        given(offerPort.cancelAccepted(OFFER_ID, NOW)).willReturn(true);
        given(serviceRequestPort.reopen(REQUEST_ID, NOW)).willReturn(true);
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(assignment(AssignmentStatus.CANCELLED)));

        // when
        final var result = service.cancelMine(CONTRACTOR_ID, ASSIGNMENT_ID, REASON);

        // then
        softly.assertThat(result.status()).isEqualTo(AssignmentStatus.CANCELLED);
        softly.assertThat(result.client()).isNull();
        softly.assertThat(result.visitCode()).isNull();
    }

    @Test
    void testCancelMine_givenOfferNoLongerAccepted_shouldThrowConflict() {
        // given
        givenContractorWithAssignment(assignment(AssignmentStatus.ASSIGNED));
        given(repository.cancel(ASSIGNMENT_ID, PARTICIPANT_CANCELLABLE, CONTRACTOR_ID, REASON, NOW)).willReturn(true);
        given(offerPort.cancelAccepted(OFFER_ID, NOW)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.cancelMine(CONTRACTOR_ID, ASSIGNMENT_ID, REASON))
                .isInstanceOf(AssignmentStateConflictException.class);
        then(serviceRequestPort).shouldHaveNoInteractions();
    }

    @Test
    void testListAll_givenStatusFilter_shouldDelegateToRepository() {
        // given
        final var assignments = Page.of(List.of(assignment(AssignmentStatus.UNDER_REVIEW)), FIRST_PAGE, 1);
        given(repository.findAll(AssignmentStatus.UNDER_REVIEW, FIRST_PAGE)).willReturn(assignments);

        // when & then
        assertThat(service.listAll(AssignmentStatus.UNDER_REVIEW, FIRST_PAGE)).isEqualTo(assignments);
    }

    @Test
    void testGet_givenMissingAssignment_shouldThrowAssignmentNotFoundException() {
        // given
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.get(ASSIGNMENT_ID)).isInstanceOf(AssignmentNotFoundException.class);
    }

    @Test
    void testAdminConfirmWork_givenWorkDone_shouldConfirmViaConsultant() {
        // given
        final var confirmed = assignment(AssignmentStatus.WORK_CONFIRMED);
        given(repository.findById(ASSIGNMENT_ID))
                .willReturn(Optional.of(assignment(AssignmentStatus.ASSIGNED)), Optional.of(confirmed));
        given(repository.confirmWork(ASSIGNMENT_ID, true, NOW, DecisionChannel.CONSULTANT)).willReturn(true);
        given(serviceRequestPort.markWorkConfirmed(REQUEST_ID, NOW)).willReturn(true);

        // when & then
        assertThat(service.adminConfirmWork(ASSIGNMENT_ID, true)).isEqualTo(confirmed);
    }

    @Test
    void testAdminConfirmQuality_givenQualityNotOk_shouldMarkRequestDisputedAndPublishEvent() {
        // given
        final var disputed = assignment(AssignmentStatus.DISPUTED);
        given(repository.findById(ASSIGNMENT_ID))
                .willReturn(Optional.of(assignment(AssignmentStatus.WORK_CONFIRMED)))
                .willReturn(Optional.of(disputed));
        given(repository.confirmQuality(ASSIGNMENT_ID, false, NOW, DecisionChannel.CONSULTANT)).willReturn(true);
        given(serviceRequestPort.markDisputed(REQUEST_ID, NOW)).willReturn(true);

        // when
        final var result = service.adminConfirmQuality(CONSULTANT_ID, ASSIGNMENT_ID, false, COMPLAINT_DESCRIPTION);

        // then
        assertThat(result).isEqualTo(disputed);
        then(eventPublisher).should().publishEvent(new QualityRejectedEvent(
                ASSIGNMENT_ID, REQUEST_ID, CONSULTANT_ID, COMPLAINT_DESCRIPTION, NOW));
    }

    @Test
    void testAdminCancel_givenUnderReview_shouldCancelAsConsultant() {
        // given
        final var cancelled = assignment(AssignmentStatus.CANCELLED);
        given(repository.findById(ASSIGNMENT_ID))
                .willReturn(Optional.of(assignment(AssignmentStatus.UNDER_REVIEW)), Optional.of(cancelled));
        given(repository.cancel(ASSIGNMENT_ID, CONSULTANT_CANCELLABLE, CONSULTANT_ID, REASON, NOW)).willReturn(true);
        given(offerPort.cancelAccepted(OFFER_ID, NOW)).willReturn(true);
        given(serviceRequestPort.reopen(REQUEST_ID, NOW)).willReturn(true);

        // when & then
        assertThat(service.adminCancel(CONSULTANT_ID, ASSIGNMENT_ID, REASON)).isEqualTo(cancelled);
    }

    @Test
    void testAdminCancel_givenCompletedAssignment_shouldThrowConflict() {
        // given
        given(repository.findById(ASSIGNMENT_ID)).willReturn(Optional.of(assignment(AssignmentStatus.COMPLETED)));

        // when & then
        assertThatThrownBy(() -> service.adminCancel(CONSULTANT_ID, ASSIGNMENT_ID, REASON))
                .isInstanceOf(AssignmentStateConflictException.class);
    }

    @Test
    void testResolveDispute_givenUpheld_shouldResolveAssignmentAndRequest() {
        // given
        given(repository.resolveDispute(ASSIGNMENT_ID, AssignmentStatus.RESOLVED)).willReturn(true);
        given(serviceRequestPort.resolveDispute(REQUEST_ID, true, NOW)).willReturn(true);

        // when
        service.resolveDispute(ASSIGNMENT_ID, REQUEST_ID, true, NOW);

        // then
        then(repository).should().resolveDispute(ASSIGNMENT_ID, AssignmentStatus.RESOLVED);
        then(serviceRequestPort).should().resolveDispute(REQUEST_ID, true, NOW);
    }

    @Test
    void testResolveDispute_givenRejected_shouldCompleteAssignmentAndRequest() {
        // given
        given(repository.resolveDispute(ASSIGNMENT_ID, AssignmentStatus.COMPLETED)).willReturn(true);
        given(serviceRequestPort.resolveDispute(REQUEST_ID, false, NOW)).willReturn(true);

        // when
        service.resolveDispute(ASSIGNMENT_ID, REQUEST_ID, false, NOW);

        // then
        then(repository).should().resolveDispute(ASSIGNMENT_ID, AssignmentStatus.COMPLETED);
        then(serviceRequestPort).should().resolveDispute(REQUEST_ID, false, NOW);
    }

    @Test
    void testResolveDispute_givenAssignmentNotDisputed_shouldThrowIllegalState() {
        // given
        given(repository.resolveDispute(ASSIGNMENT_ID, AssignmentStatus.RESOLVED)).willReturn(false);
        given(serviceRequestPort.resolveDispute(REQUEST_ID, true, NOW)).willReturn(true);

        // when & then
        assertThatThrownBy(() -> service.resolveDispute(ASSIGNMENT_ID, REQUEST_ID, true, NOW))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void testResolveDispute_givenRequestNotDisputed_shouldThrowIllegalState() {
        // given
        given(repository.resolveDispute(ASSIGNMENT_ID, AssignmentStatus.COMPLETED)).willReturn(true);
        given(serviceRequestPort.resolveDispute(REQUEST_ID, false, NOW)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.resolveDispute(ASSIGNMENT_ID, REQUEST_ID, false, NOW))
                .isInstanceOf(IllegalStateException.class);
    }


    private void givenCreatorWithAssignment(final Assignment assignment) {
        given(repository.findActiveByRequestAndCreator(REQUEST_ID, CREATOR_ID)).willReturn(Optional.of(assignment));
    }

    private void givenContractorWithAssignment(final Assignment assignment) {
        given(repository.findByIdAndContractor(ASSIGNMENT_ID, CONTRACTOR_ID)).willReturn(Optional.of(assignment));
    }
}
