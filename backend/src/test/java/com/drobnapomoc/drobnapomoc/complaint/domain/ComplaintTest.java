package com.drobnapomoc.drobnapomoc.complaint.domain;

import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.complaint;

@ExtendWith(SoftAssertionsExtension.class)
class ComplaintTest {

    @Test
    void testCanStartReview_givenAllStatuses_shouldAllowOnlyOpen(final SoftAssertions softly) {
        softly.assertThat(complaint(ComplaintStatus.OPEN).canStartReview()).isTrue();
        softly.assertThat(complaint(ComplaintStatus.IN_REVIEW).canStartReview()).isFalse();
        softly.assertThat(complaint(ComplaintStatus.CLOSED).canStartReview()).isFalse();
    }

    @Test
    void testCanClose_givenAllStatuses_shouldAllowOpenAndInReview(final SoftAssertions softly) {
        softly.assertThat(complaint(ComplaintStatus.OPEN).canClose()).isTrue();
        softly.assertThat(complaint(ComplaintStatus.IN_REVIEW).canClose()).isTrue();
        softly.assertThat(complaint(ComplaintStatus.CLOSED).canClose()).isFalse();
    }
}
