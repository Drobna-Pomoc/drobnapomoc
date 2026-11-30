package com.drobnapomoc.drobnapomoc.assignment.domain;

import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.assignment;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.finishedAssignment;
import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(SoftAssertionsExtension.class)
class AssignmentTest {

    @ParameterizedTest
    @EnumSource(AssignmentStatus.class)
    void testCanStart_givenStatus_shouldAllowOnlyAssigned(final AssignmentStatus status) {
        // when & then
        assertThat(assignment(status).canStart()).isEqualTo(status == AssignmentStatus.ASSIGNED);
    }

    @ParameterizedTest
    @EnumSource(AssignmentStatus.class)
    void testCanFinish_givenStatus_shouldAllowOnlyBeforeWorkConfirmation(final AssignmentStatus status) {
        // when & then
        assertThat(assignment(status).canFinish())
                .isEqualTo(status == AssignmentStatus.ASSIGNED || status == AssignmentStatus.IN_PROGRESS);
    }

    @Test
    void testCanFinish_givenAlreadyFinished_shouldNotAllow() {
        // when & then
        assertThat(finishedAssignment(AssignmentStatus.IN_PROGRESS).canFinish()).isFalse();
    }

    @ParameterizedTest
    @EnumSource(AssignmentStatus.class)
    void testCanConfirmWork_givenStatus_shouldAllowOnlyBeforeWorkConfirmation(final AssignmentStatus status) {
        // when & then
        assertThat(assignment(status).canConfirmWork())
                .isEqualTo(status == AssignmentStatus.ASSIGNED || status == AssignmentStatus.IN_PROGRESS);
    }

    @ParameterizedTest
    @EnumSource(AssignmentStatus.class)
    void testCanConfirmQuality_givenStatus_shouldAllowOnlyWorkConfirmed(final AssignmentStatus status) {
        // when & then
        assertThat(assignment(status).canConfirmQuality()).isEqualTo(status == AssignmentStatus.WORK_CONFIRMED);
    }

    @ParameterizedTest
    @EnumSource(AssignmentStatus.class)
    void testCanBeCancelledByParticipant_givenStatus_shouldAllowOnlyBeforeWorkConfirmation(final AssignmentStatus status) {
        // when & then
        assertThat(assignment(status).canBeCancelledByParticipant())
                .isEqualTo(status == AssignmentStatus.ASSIGNED || status == AssignmentStatus.IN_PROGRESS);
    }

    @ParameterizedTest
    @EnumSource(AssignmentStatus.class)
    void testCanBeCancelledByConsultant_givenStatus_shouldAlsoAllowUnderReview(final AssignmentStatus status) {
        // when & then
        assertThat(assignment(status).canBeCancelledByConsultant()).isEqualTo(
                status == AssignmentStatus.ASSIGNED
                        || status == AssignmentStatus.IN_PROGRESS
                        || status == AssignmentStatus.UNDER_REVIEW);
    }

    @Test
    void testForContractor_givenCancelledAssignment_shouldHideClientAndVisitCode(final SoftAssertions softly) {
        // given
        final var cancelled = assignment(AssignmentStatus.CANCELLED);

        // when
        final var view = cancelled.forContractor();

        // then
        softly.assertThat(view.client()).isNull();
        softly.assertThat(view.visitCode()).isNull();
        softly.assertThat(view.cancelReason()).isEqualTo(cancelled.cancelReason());
        softly.assertThat(view.contractor()).isEqualTo(cancelled.contractor());
    }

    @ParameterizedTest
    @EnumSource(value = AssignmentStatus.class, names = "CANCELLED", mode = EnumSource.Mode.EXCLUDE)
    void testForContractor_givenActiveAssignment_shouldKeepEverything(final AssignmentStatus status) {
        // given
        final var active = assignment(status);

        // when & then
        assertThat(active.forContractor()).isEqualTo(active);
    }
}
