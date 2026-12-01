package com.drobnapomoc.drobnapomoc.complaint.application.service;

import com.drobnapomoc.drobnapomoc.complaint.application.command.CloseComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.command.OpenComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.port.out.ComplaintRepository;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import com.drobnapomoc.drobnapomoc.complaint.domain.NewComplaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.event.ComplaintClosedEvent;
import com.drobnapomoc.drobnapomoc.complaint.domain.event.ComplaintReviewStartedEvent;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintNotFoundException;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintStateConflictException;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.domain.CurrentUserProvider;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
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

import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.ASSIGNMENT_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.COMPLAINT_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.CONTRACTOR_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.DECISION_NOTE;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.DESCRIPTION;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.HANDLED_BY;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.OPENED_AT;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.OPENED_BY;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.REQUEST_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.complaint;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class ComplaintServiceTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final Instant NOW = Instant.parse("2026-12-02T14:30:00Z");

    @Mock
    private ComplaintRepository repository;

    @Mock
    private CurrentUserProvider currentUserProvider;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private ComplaintService service;

    @BeforeEach
    void setUp() {
        service = new ComplaintService(repository, currentUserProvider, eventPublisher, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void testOpen_givenCommand_shouldCreateComplaint() {
        // given
        final var created = complaint(ComplaintStatus.OPEN);
        given(repository.create(new NewComplaint(ASSIGNMENT_ID, DESCRIPTION, OPENED_BY, OPENED_AT)))
                .willReturn(created);

        // when
        final var result = service.open(new OpenComplaintCommand(ASSIGNMENT_ID, OPENED_BY, DESCRIPTION, OPENED_AT));

        // then
        assertThat(result).isEqualTo(created);
    }

    @Test
    void testGetForMyServiceRequest_givenExistingComplaint_shouldReturnIt() {
        // given
        final var existing = complaint(ComplaintStatus.OPEN);
        givenUser(OPENED_BY, AccountRole.CLIENT);
        given(repository.findActiveByRequestAndCreator(REQUEST_ID, OPENED_BY)).willReturn(Optional.of(existing));

        // when & then
        assertThat(service.getForMyServiceRequest(REQUEST_ID)).isEqualTo(existing);
    }

    @Test
    void testGetForMyServiceRequest_givenMissingComplaint_shouldThrowNotFound() {
        // given
        givenUser(OPENED_BY, AccountRole.CLIENT);
        given(repository.findActiveByRequestAndCreator(REQUEST_ID, OPENED_BY)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getForMyServiceRequest(REQUEST_ID))
                .isInstanceOf(ComplaintNotFoundException.class);
    }

    @Test
    void testGetForMyAssignment_givenExistingComplaint_shouldReturnIt() {
        // given
        final var existing = complaint(ComplaintStatus.IN_REVIEW);
        givenUser(CONTRACTOR_ID, AccountRole.CONTRACTOR);
        given(repository.findByAssignmentAndContractor(ASSIGNMENT_ID, CONTRACTOR_ID)).willReturn(Optional.of(existing));

        // when & then
        assertThat(service.getForMyAssignment(ASSIGNMENT_ID)).isEqualTo(existing);
    }

    @Test
    void testGetForMyAssignment_givenMissingComplaint_shouldThrowNotFound() {
        // given
        givenUser(CONTRACTOR_ID, AccountRole.CONTRACTOR);
        given(repository.findByAssignmentAndContractor(ASSIGNMENT_ID, CONTRACTOR_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.getForMyAssignment(ASSIGNMENT_ID))
                .isInstanceOf(ComplaintNotFoundException.class);
    }

    @Test
    void testListAll_givenStatusFilter_shouldDelegateToRepository() {
        // given
        final var complaints = Page.of(List.of(complaint(ComplaintStatus.OPEN)), FIRST_PAGE, 1);
        given(repository.findAll(ComplaintStatus.OPEN, FIRST_PAGE)).willReturn(complaints);

        // when & then
        assertThat(service.listAll(ComplaintStatus.OPEN, FIRST_PAGE)).isEqualTo(complaints);
    }

    @Test
    void testGet_givenExistingComplaint_shouldReturnIt() {
        // given
        final var existing = complaint(ComplaintStatus.CLOSED);
        given(repository.findById(COMPLAINT_ID)).willReturn(Optional.of(existing));

        // when & then
        assertThat(service.get(COMPLAINT_ID)).isEqualTo(existing);
    }

    @Test
    void testGet_givenMissingComplaint_shouldThrowNotFound() {
        // given
        given(repository.findById(COMPLAINT_ID)).willReturn(Optional.empty());

        // when & then
        assertThatThrownBy(() -> service.get(COMPLAINT_ID)).isInstanceOf(ComplaintNotFoundException.class);
    }

    @Test
    void testStartReview_givenOpenComplaint_shouldMoveToInReview() {
        // given
        final var inReview = complaint(ComplaintStatus.IN_REVIEW);
        givenUser(HANDLED_BY, AccountRole.CONSULTANT);
        given(repository.findById(COMPLAINT_ID))
                .willReturn(Optional.of(complaint(ComplaintStatus.OPEN)))
                .willReturn(Optional.of(inReview));
        given(repository.startReview(COMPLAINT_ID, HANDLED_BY)).willReturn(true);

        // when & then
        assertThat(service.startReview(COMPLAINT_ID)).isEqualTo(inReview);
        then(eventPublisher).should().publishEvent(new ComplaintReviewStartedEvent(
                COMPLAINT_ID, complaint(ComplaintStatus.OPEN).serviceRequestId()));
    }

    @Test
    void testStartReview_givenInReviewComplaint_shouldThrowConflict() {
        // given
        given(repository.findById(COMPLAINT_ID)).willReturn(Optional.of(complaint(ComplaintStatus.IN_REVIEW)));

        // when & then
        assertThatThrownBy(() -> service.startReview(COMPLAINT_ID))
                .isInstanceOfSatisfying(ComplaintStateConflictException.class, ex -> assertThat(ex.userMessage())
                        .isEqualTo(ComplaintStateConflictException.START_REVIEW_NOT_ALLOWED));
    }

    @Test
    void testStartReview_givenConcurrentChange_shouldThrowConflict() {
        // given
        givenUser(HANDLED_BY, AccountRole.CONSULTANT);
        given(repository.findById(COMPLAINT_ID)).willReturn(Optional.of(complaint(ComplaintStatus.OPEN)));
        given(repository.startReview(COMPLAINT_ID, HANDLED_BY)).willReturn(false);

        // when & then
        assertThatThrownBy(() -> service.startReview(COMPLAINT_ID))
                .isInstanceOf(ComplaintStateConflictException.class);
    }

    @Test
    void testClose_givenOpenComplaint_shouldTrimNoteAndCloseDirectly() {
        // given
        final var closed = complaint(ComplaintStatus.CLOSED);
        givenUser(HANDLED_BY, AccountRole.ADMIN);
        given(repository.findById(COMPLAINT_ID))
                .willReturn(Optional.of(complaint(ComplaintStatus.OPEN)))
                .willReturn(Optional.of(closed));
        given(repository.close(COMPLAINT_ID, HANDLED_BY, ComplaintDecision.UPHELD, DECISION_NOTE, NOW))
                .willReturn(true);

        // when
        final var result = service.close(new CloseComplaintCommand(
                COMPLAINT_ID, ComplaintDecision.UPHELD, "  " + DECISION_NOTE + "  "));

        // then
        assertThat(result).isEqualTo(closed);
    }

    @Test
    void testClose_givenInReviewComplaint_shouldClose() {
        // given
        final var closed = complaint(ComplaintStatus.CLOSED);
        givenUser(HANDLED_BY, AccountRole.CONSULTANT);
        given(repository.findById(COMPLAINT_ID))
                .willReturn(Optional.of(complaint(ComplaintStatus.IN_REVIEW)))
                .willReturn(Optional.of(closed));
        given(repository.close(COMPLAINT_ID, HANDLED_BY, ComplaintDecision.REJECTED, DECISION_NOTE, NOW))
                .willReturn(true);

        // when
        final var result = service.close(new CloseComplaintCommand(
                COMPLAINT_ID, ComplaintDecision.REJECTED, DECISION_NOTE));

        // then
        assertThat(result).isEqualTo(closed);
        then(eventPublisher).should().publishEvent(new ComplaintClosedEvent(
                COMPLAINT_ID, complaint(ComplaintStatus.IN_REVIEW).serviceRequestId(), ComplaintDecision.REJECTED));
    }

    @Test
    void testClose_givenAlreadyClosed_shouldThrowConflict() {
        // given
        given(repository.findById(COMPLAINT_ID)).willReturn(Optional.of(complaint(ComplaintStatus.CLOSED)));

        // when & then
        assertThatThrownBy(() -> service.close(new CloseComplaintCommand(
                COMPLAINT_ID, ComplaintDecision.UPHELD, DECISION_NOTE)))
                .isInstanceOfSatisfying(ComplaintStateConflictException.class, ex -> assertThat(ex.userMessage())
                        .isEqualTo(ComplaintStateConflictException.ALREADY_CLOSED));
    }

    @Test
    void testClose_givenBlankDecisionNote_shouldThrowValidationBeforeLookup() {
        // when & then
        assertThatThrownBy(() -> service.close(new CloseComplaintCommand(
                COMPLAINT_ID, ComplaintDecision.UPHELD, "   ")))
                .isInstanceOfSatisfying(ComplaintValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation(
                                "decisionNote", ComplaintService.DECISION_NOTE_BLANK)));
        then(repository).shouldHaveNoInteractions();
    }

    @Test
    void testClose_givenTooLongDecisionNote_shouldThrowValidationBeforeLookup() {
        // when & then
        assertThatThrownBy(() -> service.close(new CloseComplaintCommand(
                COMPLAINT_ID, ComplaintDecision.UPHELD, "a".repeat(2001))))
                .isInstanceOfSatisfying(ComplaintValidationException.class, ex -> assertThat(ex.violations())
                        .containsExactly(new FieldViolation(
                                "decisionNote", ComplaintService.DECISION_NOTE_TOO_LONG)));
        then(repository).shouldHaveNoInteractions();
    }

    private void givenUser(final long id, final AccountRole role) {
        given(currentUserProvider.require()).willReturn(new CurrentUser(id, "user" + id + "@example.com", Set.of(role)));
    }
}
