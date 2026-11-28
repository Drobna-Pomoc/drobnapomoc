package com.drobnapomoc.drobnapomoc.complaint.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.ComplaintDecisionRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintStatusRest;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;

import java.time.ZoneOffset;
import java.util.List;

import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.ASSIGNMENT_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.CLOSED_AT;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.COMPLAINT_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.CONTRACTOR_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.DECISION_NOTE;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.DESCRIPTION;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.HANDLED_BY;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.OPENED_AT;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.OPENED_BY;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.REQUEST_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.complaint;

@ExtendWith(SoftAssertionsExtension.class)
class ComplaintWebMapperTest {

    private final ComplaintWebMapper mapper = Mappers.getMapper(ComplaintWebMapper.class);

    @Test
    void testToRest_givenClosedComplaint_shouldMapAllFields(final SoftAssertions softly) {
        // when
        final var rest = mapper.toRest(complaint(ComplaintStatus.CLOSED));

        // then
        softly.assertThat(rest.getId()).isEqualTo(COMPLAINT_ID);
        softly.assertThat(rest.getAssignmentId()).isEqualTo(ASSIGNMENT_ID);
        softly.assertThat(rest.getServiceRequestId()).isEqualTo(REQUEST_ID);
        softly.assertThat(rest.getContractorId()).isEqualTo(CONTRACTOR_ID);
        softly.assertThat(rest.getStatus()).isEqualTo(ComplaintStatusRest.CLOSED);
        softly.assertThat(rest.getDescription()).isEqualTo(DESCRIPTION);
        softly.assertThat(rest.getOpenedBy()).isEqualTo(OPENED_BY);
        softly.assertThat(rest.getHandledBy()).isEqualTo(HANDLED_BY);
        softly.assertThat(rest.getDecision()).isEqualTo(ComplaintDecisionRest.UPHELD);
        softly.assertThat(rest.getDecisionNote()).isEqualTo(DECISION_NOTE);
        softly.assertThat(rest.getOpenedAt()).isEqualTo(OPENED_AT.atOffset(ZoneOffset.UTC));
        softly.assertThat(rest.getClosedAt()).isEqualTo(CLOSED_AT.atOffset(ZoneOffset.UTC));
    }

    @Test
    void testToRest_givenOpenComplaint_shouldKeepOptionalFieldsNull(final SoftAssertions softly) {
        // when
        final var rest = mapper.toRest(complaint(ComplaintStatus.OPEN));

        // then
        softly.assertThat(rest.getStatus()).isEqualTo(ComplaintStatusRest.OPEN);
        softly.assertThat(rest.getHandledBy()).isNull();
        softly.assertThat(rest.getDecision()).isNull();
        softly.assertThat(rest.getDecisionNote()).isNull();
        softly.assertThat(rest.getClosedAt()).isNull();
    }

    @Test
    void testToDomainAndList_givenEnumsAndList_shouldMapValues(final SoftAssertions softly) {
        // when & then
        softly.assertThat(mapper.toDomain((ComplaintStatusRest) null)).isNull();
        softly.assertThat(mapper.toDomain(ComplaintStatusRest.IN_REVIEW)).isEqualTo(ComplaintStatus.IN_REVIEW);
        softly.assertThat(mapper.toDomain(ComplaintDecisionRest.REJECTED)).isEqualTo(ComplaintDecision.REJECTED);
        softly.assertThat(mapper.toRestComplaints(List.of(complaint(ComplaintStatus.OPEN)))).hasSize(1);
    }
}
