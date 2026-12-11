package com.drobnapomoc.drobnapomoc.assignment.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentClient;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentContractor;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.NewAssignment;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

import java.time.Instant;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@RepositoryTest
@Import({JdbcAssignmentRepository.class, AssignmentRowMapper.class})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcAssignmentRepositoryTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final long SEEDED_ASSIGNMENT_ID = 1L;
    private static final long ACCEPTED_REQUEST_ID = 3L;
    private static final long WITHDRAWN_OFFER_ID = 2L;
    private static final long REQUEST_CREATOR_ID = 2L;
    private static final long OTHER_ACCOUNT_ID = 1L;
    private static final long ASSIGNED_CONTRACTOR_ID = 4L;
    private static final long OTHER_CONTRACTOR_ID = 3L;
    private static final long CONSULTANT_ID = 6L;
    private static final long MISSING_ID = 999_999L;
    private static final Instant SCHEDULED_START = Instant.parse("2026-12-02T09:00:00Z");
    private static final Instant NOW = Instant.parse("2026-12-02T11:00:00Z");
    private static final String REASON = "Senior zrezygnował z usługi.";

    @Autowired
    private JdbcAssignmentRepository repository;

    @Test
    void testFindById_givenSeededAssignment_shouldMapRequestClientAndContractor(final SoftAssertions softly) {
        // when
        final var found = repository.findById(SEEDED_ASSIGNMENT_ID);

        // then
        softly.assertThat(found).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.ASSIGNED);
            softly.assertThat(assignment.serviceRequestId()).isEqualTo(ACCEPTED_REQUEST_ID);
            softly.assertThat(assignment.offerId()).isEqualTo(1L);
            softly.assertThat(assignment.categoryId()).isEqualTo(1L);
            softly.assertThat(assignment.description()).isEqualTo("Zapchany odpływ w wannie.");
            softly.assertThat(assignment.preferredFrom()).isNull();
            softly.assertThat(assignment.client()).isEqualTo(new AssignmentClient(
                    "Henryk", "Zieliński", "+48600123458", "ul. Krótka", "7", null, "22-100", 3L));
            softly.assertThat(assignment.contractor()).isEqualTo(new AssignmentContractor(
                    ASSIGNED_CONTRACTOR_ID, "Marek", "Złotarączka", "+48600000004"));
            softly.assertThat(assignment.scheduledStart()).isEqualTo(SCHEDULED_START);
            softly.assertThat(assignment.priceMinor()).isEqualTo(15000L);
            softly.assertThat(assignment.visitCode()).isEqualTo("4821");
            softly.assertThat(assignment.startedAt()).isNull();
            softly.assertThat(assignment.workDone()).isNull();
            softly.assertThat(assignment.cancelledAt()).isNull();
            softly.assertThat(assignment.createdAt()).isEqualTo(Instant.parse("2026-11-22T12:00:00Z"));
        });
    }

    @Test
    void testFindById_givenMissingId_shouldReturnEmpty() {
        // when & then
        assertThat(repository.findById(MISSING_ID)).isEmpty();
    }

    @Test
    void testFindActiveByRequestAndCreator_givenCreatorAndOtherAccount_shouldReturnOnlyForCreator(final SoftAssertions softly) {
        // when & then
        softly.assertThat(repository.findActiveByRequestAndCreator(ACCEPTED_REQUEST_ID, REQUEST_CREATOR_ID))
                .hasValueSatisfying(assignment -> softly.assertThat(assignment.id()).isEqualTo(SEEDED_ASSIGNMENT_ID));
        softly.assertThat(repository.findActiveByRequestAndCreator(ACCEPTED_REQUEST_ID, OTHER_ACCOUNT_ID)).isEmpty();
    }

    @Test
    void testFindActiveByRequestAndCreator_givenCancelledAssignment_shouldReturnEmpty() {
        // given
        repository.cancel(SEEDED_ASSIGNMENT_ID, Assignment.PARTICIPANT_CANCELLABLE, REQUEST_CREATOR_ID, REASON, NOW);

        // when & then
        assertThat(repository.findActiveByRequestAndCreator(ACCEPTED_REQUEST_ID, REQUEST_CREATOR_ID)).isEmpty();
    }

    @Test
    void testFindByIdAndContractor_givenAssignedAndOtherContractor_shouldReturnOnlyForAssigned(final SoftAssertions softly) {
        // when & then
        softly.assertThat(repository.findByIdAndContractor(SEEDED_ASSIGNMENT_ID, ASSIGNED_CONTRACTOR_ID)).isPresent();
        softly.assertThat(repository.findByIdAndContractor(SEEDED_ASSIGNMENT_ID, OTHER_CONTRACTOR_ID)).isEmpty();
    }

    @Test
    void testMarkStarted_givenAssignedAssignment_shouldMoveToInProgressOnce(final SoftAssertions softly) {
        // when
        final var first = repository.markStarted(SEEDED_ASSIGNMENT_ID, NOW);
        final var second = repository.markStarted(SEEDED_ASSIGNMENT_ID, NOW);

        // then
        softly.assertThat(first).isTrue();
        softly.assertThat(second).isFalse();
        softly.assertThat(repository.findById(SEEDED_ASSIGNMENT_ID)).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.IN_PROGRESS);
            softly.assertThat(assignment.startedAt()).isEqualTo(NOW);
        });
    }

    @Test
    void testFindActiveByRequest_givenSeededAssignment_shouldReturnItUntilCancelled(final SoftAssertions softly) {
        // when
        final var active = repository.findActiveByRequest(ACCEPTED_REQUEST_ID);
        repository.cancel(SEEDED_ASSIGNMENT_ID, Set.of(AssignmentStatus.ASSIGNED), CONSULTANT_ID, REASON, NOW);
        final var afterCancel = repository.findActiveByRequest(ACCEPTED_REQUEST_ID);

        // then
        softly.assertThat(active).get().extracting(Assignment::id).isEqualTo(SEEDED_ASSIGNMENT_ID);
        softly.assertThat(afterCancel).isEmpty();
    }

    @Test
    void testMarkFinished_givenAssignedAssignment_shouldSetFinishedAtOnceWithoutChangingStatus(
            final SoftAssertions softly
    ) {
        // when
        final var first = repository.markFinished(SEEDED_ASSIGNMENT_ID, NOW);
        final var second = repository.markFinished(SEEDED_ASSIGNMENT_ID, NOW);

        // then
        softly.assertThat(first).isTrue();
        softly.assertThat(second).isFalse();
        softly.assertThat(repository.findById(SEEDED_ASSIGNMENT_ID)).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.ASSIGNED);
            softly.assertThat(assignment.finishedAt()).isEqualTo(NOW);
        });
    }

    @Test
    void testMarkFinished_givenWorkConfirmed_shouldNotChangeIt() {
        // given
        repository.confirmWork(SEEDED_ASSIGNMENT_ID, true, NOW, DecisionChannel.APP);

        // when & then
        assertThat(repository.markFinished(SEEDED_ASSIGNMENT_ID, NOW)).isFalse();
    }

    @Test
    void testConfirmWork_givenNegativeAnswer_shouldMoveToUnderReview(final SoftAssertions softly) {
        // when
        final var confirmed = repository.confirmWork(SEEDED_ASSIGNMENT_ID, false, NOW, DecisionChannel.APP);

        // then
        softly.assertThat(confirmed).isTrue();
        softly.assertThat(repository.findById(SEEDED_ASSIGNMENT_ID)).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.UNDER_REVIEW);
            softly.assertThat(assignment.workDone()).isFalse();
            softly.assertThat(assignment.workDoneAt()).isEqualTo(NOW);
            softly.assertThat(assignment.workDoneVia()).isEqualTo(DecisionChannel.APP);
        });
    }

    @Test
    void testConfirmQuality_givenWorkConfirmed_shouldCompleteAssignment(final SoftAssertions softly) {
        // given
        repository.confirmWork(SEEDED_ASSIGNMENT_ID, true, NOW, DecisionChannel.APP);
        final var qualityAt = NOW.plusSeconds(600);

        // when
        final var confirmed = repository.confirmQuality(SEEDED_ASSIGNMENT_ID, true, qualityAt, DecisionChannel.CONSULTANT);

        // then
        softly.assertThat(confirmed).isTrue();
        softly.assertThat(repository.findById(SEEDED_ASSIGNMENT_ID)).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.COMPLETED);
            softly.assertThat(assignment.workDone()).isTrue();
            softly.assertThat(assignment.qualityOk()).isTrue();
            softly.assertThat(assignment.qualityAt()).isEqualTo(qualityAt);
            softly.assertThat(assignment.qualityVia()).isEqualTo(DecisionChannel.CONSULTANT);
        });
    }

    @Test
    void testConfirmQuality_givenNegativeAnswer_shouldMoveToDisputed() {
        // given
        repository.confirmWork(SEEDED_ASSIGNMENT_ID, true, NOW, DecisionChannel.APP);

        // when
        repository.confirmQuality(SEEDED_ASSIGNMENT_ID, false, NOW, DecisionChannel.APP);

        // then
        assertThat(repository.findById(SEEDED_ASSIGNMENT_ID))
                .hasValueSatisfying(assignment -> assertThat(assignment.status()).isEqualTo(AssignmentStatus.DISPUTED));
    }

    @Test
    void testConfirmQuality_givenWorkNotConfirmed_shouldReturnFalse() {
        // when & then
        assertThat(repository.confirmQuality(SEEDED_ASSIGNMENT_ID, true, NOW, DecisionChannel.APP)).isFalse();
    }

    @Test
    void testResolveDispute_givenDisputedAndResolvedTarget_shouldMoveToResolvedKeepingQualityFalse(final SoftAssertions softly) {
        // given
        repository.confirmWork(SEEDED_ASSIGNMENT_ID, true, NOW, DecisionChannel.APP);
        repository.confirmQuality(SEEDED_ASSIGNMENT_ID, false, NOW, DecisionChannel.APP);

        // when
        final var resolved = repository.resolveDispute(SEEDED_ASSIGNMENT_ID, AssignmentStatus.RESOLVED);

        // then
        softly.assertThat(resolved).isTrue();
        softly.assertThat(repository.findById(SEEDED_ASSIGNMENT_ID)).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.RESOLVED);
            softly.assertThat(assignment.qualityOk()).isFalse();
        });
    }

    @Test
    void testResolveDispute_givenDisputedAndCompletedTarget_shouldMoveToCompletedKeepingQualityFalse(final SoftAssertions softly) {
        // given
        repository.confirmWork(SEEDED_ASSIGNMENT_ID, true, NOW, DecisionChannel.APP);
        repository.confirmQuality(SEEDED_ASSIGNMENT_ID, false, NOW, DecisionChannel.APP);

        // when
        final var resolved = repository.resolveDispute(SEEDED_ASSIGNMENT_ID, AssignmentStatus.COMPLETED);

        // then
        softly.assertThat(resolved).isTrue();
        softly.assertThat(repository.findById(SEEDED_ASSIGNMENT_ID)).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.COMPLETED);
            softly.assertThat(assignment.qualityOk()).isFalse();
        });
    }

    @Test
    void testResolveDispute_givenNonDisputedAssignment_shouldReturnFalse() {
        // when & then
        assertThat(repository.resolveDispute(SEEDED_ASSIGNMENT_ID, AssignmentStatus.RESOLVED)).isFalse();
    }

    @Test
    void testCancel_givenAllowedStatus_shouldStoreCancellation(final SoftAssertions softly) {
        // when
        final var cancelled = repository.cancel(
                SEEDED_ASSIGNMENT_ID, Assignment.CONSULTANT_CANCELLABLE, CONSULTANT_ID, REASON, NOW);

        // then
        softly.assertThat(cancelled).isTrue();
        softly.assertThat(repository.findById(SEEDED_ASSIGNMENT_ID)).hasValueSatisfying(assignment -> {
            softly.assertThat(assignment.status()).isEqualTo(AssignmentStatus.CANCELLED);
            softly.assertThat(assignment.cancelledAt()).isEqualTo(NOW);
            softly.assertThat(assignment.cancelReason()).isEqualTo(REASON);
        });
    }

    @Test
    void testCancel_givenStatusOutsideAllowedSet_shouldReturnFalse() {
        // given
        repository.confirmWork(SEEDED_ASSIGNMENT_ID, false, NOW, DecisionChannel.APP);

        // when & then
        assertThat(repository.cancel(
                SEEDED_ASSIGNMENT_ID, Assignment.PARTICIPANT_CANCELLABLE, REQUEST_CREATOR_ID, REASON, NOW)).isFalse();
    }

    @Test
    void testCreate_givenRequestWithoutActiveAssignment_shouldInsertAssignedAssignment(final SoftAssertions softly) {
        // given
        repository.cancel(SEEDED_ASSIGNMENT_ID, Assignment.PARTICIPANT_CANCELLABLE, REQUEST_CREATOR_ID, REASON, NOW);
        final var createdAt = NOW.plusSeconds(60);

        // when
        final var created = repository.create(new NewAssignment(
                ACCEPTED_REQUEST_ID, WITHDRAWN_OFFER_ID, ASSIGNED_CONTRACTOR_ID, SCHEDULED_START, 17000L, "0042", createdAt));

        // then
        softly.assertThat(created.id()).isGreaterThan(SEEDED_ASSIGNMENT_ID);
        softly.assertThat(created.status()).isEqualTo(AssignmentStatus.ASSIGNED);
        softly.assertThat(created.offerId()).isEqualTo(WITHDRAWN_OFFER_ID);
        softly.assertThat(created.priceMinor()).isEqualTo(17000L);
        softly.assertThat(created.visitCode()).isEqualTo("0042");
        softly.assertThat(created.createdAt()).isEqualTo(createdAt);
    }

    @Test
    void testFindAllAndFindByContractor_givenTwoAssignments_shouldFilterByStatusAndOrderNewestFirst(final SoftAssertions softly) {
        // given
        repository.cancel(SEEDED_ASSIGNMENT_ID, Assignment.PARTICIPANT_CANCELLABLE, REQUEST_CREATOR_ID, REASON, NOW);
        final var created = repository.create(new NewAssignment(
                ACCEPTED_REQUEST_ID, WITHDRAWN_OFFER_ID, ASSIGNED_CONTRACTOR_ID, SCHEDULED_START, 17000L, "0042", NOW));

        // when
        final var all = repository.findAll(null, FIRST_PAGE).items();
        final var cancelled = repository.findAll(AssignmentStatus.CANCELLED, FIRST_PAGE).items();
        final var mine = repository.findByContractor(ASSIGNED_CONTRACTOR_ID, FIRST_PAGE).items();
        final var others = repository.findByContractor(OTHER_CONTRACTOR_ID, FIRST_PAGE).items();

        // then
        softly.assertThat(all).extracting(Assignment::id).containsExactly(created.id(), SEEDED_ASSIGNMENT_ID);
        softly.assertThat(cancelled).extracting(Assignment::id).containsExactly(SEEDED_ASSIGNMENT_ID);
        softly.assertThat(mine).extracting(Assignment::id).containsExactly(created.id(), SEEDED_ASSIGNMENT_ID);
        softly.assertThat(others).isEmpty();
    }
    @Test
    void testFindAll_givenPageSizeOne_shouldReturnPagesNewestFirstWithTotals(final SoftAssertions softly) {
        // given
        repository.cancel(SEEDED_ASSIGNMENT_ID, Assignment.PARTICIPANT_CANCELLABLE, REQUEST_CREATOR_ID, REASON, NOW);
        final var created = repository.create(new NewAssignment(
                ACCEPTED_REQUEST_ID, WITHDRAWN_OFFER_ID, ASSIGNED_CONTRACTOR_ID, SCHEDULED_START, 17000L, "0042", NOW));

        // when
        final var first = repository.findAll(null, new PageRequest(0, 1));
        final var second = repository.findAll(null, new PageRequest(1, 1));
        final var beyond = repository.findAll(null, new PageRequest(2, 1));

        // then
        softly.assertThat(first.items()).extracting(Assignment::id).containsExactly(created.id());
        softly.assertThat(first.totalElements()).isEqualTo(2);
        softly.assertThat(first.totalPages()).isEqualTo(2);
        softly.assertThat(second.items()).extracting(Assignment::id).containsExactly(SEEDED_ASSIGNMENT_ID);
        softly.assertThat(beyond.items()).isEmpty();
        softly.assertThat(beyond.totalElements()).isEqualTo(2);
    }
}
