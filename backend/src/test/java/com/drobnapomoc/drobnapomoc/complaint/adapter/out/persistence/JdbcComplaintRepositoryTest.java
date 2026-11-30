package com.drobnapomoc.drobnapomoc.complaint.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import com.drobnapomoc.drobnapomoc.complaint.domain.NewComplaint;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

@RepositoryTest
@Import({JdbcComplaintRepository.class, ComplaintRowMapper.class})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcComplaintRepositoryTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final long SEEDED_ASSIGNMENT_ID = 1L;
    private static final long SEEDED_REQUEST_ID = 3L;
    private static final long REQUEST_CREATOR_ID = 2L;
    private static final long OTHER_ACCOUNT_ID = 1L;
    private static final long ASSIGNED_CONTRACTOR_ID = 4L;
    private static final long OTHER_CONTRACTOR_ID = 3L;
    private static final long CONSULTANT_ID = 6L;
    private static final long ADMIN_ID = 9L;
    private static final long MISSING_ID = 999_999L;
    private static final String DESCRIPTION = "Kran nadal kapie po naprawie.";
    private static final String DECISION_NOTE = "Potwierdzono usterkę po weryfikacji zdjęć.";
    private static final Instant OPENED_AT = Instant.parse("2026-12-02T10:00:00Z");
    private static final Instant CLOSED_AT = Instant.parse("2026-12-02T15:00:00Z");

    @Autowired
    private JdbcComplaintRepository repository;

    @Test
    void testCreateAndFindById_givenNewComplaint_shouldPersistOpenComplaintAndJoinAssignment(final SoftAssertions softly) {
        // when
        final var created = repository.create(new NewComplaint(
                SEEDED_ASSIGNMENT_ID, DESCRIPTION, REQUEST_CREATOR_ID, OPENED_AT));

        // then
        softly.assertThat(created.id()).isPositive();
        softly.assertThat(created.assignmentId()).isEqualTo(SEEDED_ASSIGNMENT_ID);
        softly.assertThat(created.serviceRequestId()).isEqualTo(SEEDED_REQUEST_ID);
        softly.assertThat(created.contractorId()).isEqualTo(ASSIGNED_CONTRACTOR_ID);
        softly.assertThat(created.status()).isEqualTo(ComplaintStatus.OPEN);
        softly.assertThat(created.description()).isEqualTo(DESCRIPTION);
        softly.assertThat(created.openedBy()).isEqualTo(REQUEST_CREATOR_ID);
        softly.assertThat(created.handledBy()).isNull();
        softly.assertThat(created.decision()).isNull();
        softly.assertThat(created.decisionNote()).isNull();
        softly.assertThat(created.openedAt()).isEqualTo(OPENED_AT);
        softly.assertThat(created.closedAt()).isNull();
        softly.assertThat(repository.findById(created.id())).contains(created);
        softly.assertThat(repository.findById(MISSING_ID)).isEmpty();
    }

    @Test
    void testCreate_givenNullOpenedBy_shouldPersistNullOpenedBy() {
        // when
        final var created = repository.create(new NewComplaint(SEEDED_ASSIGNMENT_ID, DESCRIPTION, null, OPENED_AT));

        // then
        assertThat(created.openedBy()).isNull();
    }

    @Test
    void testFindActiveByRequestAndCreator_givenCreatorAndOtherAccount_shouldReturnOnlyForCreator(final SoftAssertions softly) {
        // given
        final var created = repository.create(new NewComplaint(
                SEEDED_ASSIGNMENT_ID, DESCRIPTION, REQUEST_CREATOR_ID, OPENED_AT));

        // when & then
        softly.assertThat(repository.findActiveByRequestAndCreator(SEEDED_REQUEST_ID, REQUEST_CREATOR_ID))
                .contains(created);
        softly.assertThat(repository.findActiveByRequestAndCreator(SEEDED_REQUEST_ID, OTHER_ACCOUNT_ID)).isEmpty();
        softly.assertThat(repository.findActiveByRequestAndCreator(1L, OTHER_ACCOUNT_ID)).isEmpty();
    }

    @Test
    void testFindByAssignmentAndContractor_givenAssignedAndOtherContractor_shouldReturnOnlyForAssigned(final SoftAssertions softly) {
        // given
        final var created = repository.create(new NewComplaint(
                SEEDED_ASSIGNMENT_ID, DESCRIPTION, REQUEST_CREATOR_ID, OPENED_AT));

        // when & then
        softly.assertThat(repository.findByAssignmentAndContractor(SEEDED_ASSIGNMENT_ID, ASSIGNED_CONTRACTOR_ID))
                .contains(created);
        softly.assertThat(repository.findByAssignmentAndContractor(SEEDED_ASSIGNMENT_ID, OTHER_CONTRACTOR_ID))
                .isEmpty();
    }

    @Test
    void testStartReview_givenOpenComplaint_shouldMoveToInReviewOnce(final SoftAssertions softly) {
        // given
        final var created = repository.create(new NewComplaint(
                SEEDED_ASSIGNMENT_ID, DESCRIPTION, REQUEST_CREATOR_ID, OPENED_AT));

        // when
        final var first = repository.startReview(created.id(), CONSULTANT_ID);
        final var second = repository.startReview(created.id(), ADMIN_ID);

        // then
        softly.assertThat(first).isTrue();
        softly.assertThat(second).isFalse();
        softly.assertThat(repository.findById(created.id())).hasValueSatisfying(complaint -> {
            softly.assertThat(complaint.status()).isEqualTo(ComplaintStatus.IN_REVIEW);
            softly.assertThat(complaint.handledBy()).isEqualTo(CONSULTANT_ID);
            softly.assertThat(complaint.decision()).isNull();
            softly.assertThat(complaint.closedAt()).isNull();
        });
    }

    @Test
    void testClose_givenOpenComplaint_shouldMoveDirectlyToClosedOnce(final SoftAssertions softly) {
        // given
        final var created = repository.create(new NewComplaint(
                SEEDED_ASSIGNMENT_ID, DESCRIPTION, REQUEST_CREATOR_ID, OPENED_AT));

        // when
        final var first = repository.close(
                created.id(), CONSULTANT_ID, ComplaintDecision.UPHELD, DECISION_NOTE, CLOSED_AT);
        final var second = repository.close(
                created.id(), ADMIN_ID, ComplaintDecision.REJECTED, DECISION_NOTE, CLOSED_AT);

        // then
        softly.assertThat(first).isTrue();
        softly.assertThat(second).isFalse();
        softly.assertThat(repository.findById(created.id())).hasValueSatisfying(complaint -> {
            softly.assertThat(complaint.status()).isEqualTo(ComplaintStatus.CLOSED);
            softly.assertThat(complaint.handledBy()).isEqualTo(CONSULTANT_ID);
            softly.assertThat(complaint.decision()).isEqualTo(ComplaintDecision.UPHELD);
            softly.assertThat(complaint.decisionNote()).isEqualTo(DECISION_NOTE);
            softly.assertThat(complaint.closedAt()).isEqualTo(CLOSED_AT);
        });
    }

    @Test
    void testClose_givenInReviewComplaint_shouldCloseAndUpdateHandledBy(final SoftAssertions softly) {
        // given
        final var created = repository.create(new NewComplaint(
                SEEDED_ASSIGNMENT_ID, DESCRIPTION, REQUEST_CREATOR_ID, OPENED_AT));
        repository.startReview(created.id(), CONSULTANT_ID);

        // when
        final var closed = repository.close(
                created.id(), ADMIN_ID, ComplaintDecision.REJECTED, DECISION_NOTE, CLOSED_AT);

        // then
        softly.assertThat(closed).isTrue();
        softly.assertThat(repository.findById(created.id())).hasValueSatisfying(complaint -> {
            softly.assertThat(complaint.status()).isEqualTo(ComplaintStatus.CLOSED);
            softly.assertThat(complaint.handledBy()).isEqualTo(ADMIN_ID);
            softly.assertThat(complaint.decision()).isEqualTo(ComplaintDecision.REJECTED);
            softly.assertThat(complaint.decisionNote()).isEqualTo(DECISION_NOTE);
            softly.assertThat(complaint.closedAt()).isEqualTo(CLOSED_AT);
        });
    }

    @Test
    void testFindAll_givenStatusFilter_shouldReturnMatchingComplaints(final SoftAssertions softly) {
        // given
        final var created = repository.create(new NewComplaint(
                SEEDED_ASSIGNMENT_ID, DESCRIPTION, REQUEST_CREATOR_ID, OPENED_AT));

        // when & then
        softly.assertThat(repository.findAll(null, FIRST_PAGE).items()).extracting(Complaint::id).containsExactly(created.id());
        softly.assertThat(repository.findAll(ComplaintStatus.OPEN, FIRST_PAGE).items()).extracting(Complaint::id).containsExactly(created.id());
        softly.assertThat(repository.findAll(ComplaintStatus.IN_REVIEW, FIRST_PAGE).items()).isEmpty();

        repository.startReview(created.id(), CONSULTANT_ID);
        softly.assertThat(repository.findAll(ComplaintStatus.OPEN, FIRST_PAGE).items()).isEmpty();
        softly.assertThat(repository.findAll(ComplaintStatus.IN_REVIEW, FIRST_PAGE).items()).extracting(Complaint::id).containsExactly(created.id());
    }
}
