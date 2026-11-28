package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.DecisionChannelRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestClientRest;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.ASSIGNMENT_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.CONTRACTOR_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.OFFER_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.PRICE_MINOR;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.REQUEST_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.VISIT_CODE;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.assignment;

@ExtendWith(SoftAssertionsExtension.class)
class AssignmentWebMapperTest {

    private final AssignmentWebMapper mapper = Mappers.getMapper(AssignmentWebMapper.class);

    @Test
    void testToRest_givenCompletedAssignment_shouldMapAllFieldsInUtc(final SoftAssertions softly) {
        // when
        final var rest = mapper.toRest(assignment(AssignmentStatus.COMPLETED));

        // then
        softly.assertThat(rest.getId()).isEqualTo(ASSIGNMENT_ID);
        softly.assertThat(rest.getStatus()).isEqualTo(AssignmentStatusRest.COMPLETED);
        softly.assertThat(rest.getServiceRequestId()).isEqualTo(REQUEST_ID);
        softly.assertThat(rest.getOfferId()).isEqualTo(OFFER_ID);
        softly.assertThat(rest.getClient()).isNotNull()
                .extracting(ServiceRequestClientRest::getFirstName, ServiceRequestClientRest::getApartmentNumber)
                .containsExactly("Janina", "5");
        softly.assertThat(rest.getContractor().getId()).isEqualTo(CONTRACTOR_ID);
        softly.assertThat(rest.getContractor().getPhone()).isEqualTo("+48600000003");
        softly.assertThat(rest.getScheduledStart()).isEqualTo(OffsetDateTime.of(2026, 12, 2, 9, 0, 0, 0, ZoneOffset.UTC));
        softly.assertThat(rest.getPriceMinor()).isEqualTo(PRICE_MINOR);
        softly.assertThat(rest.getVisitCode()).isEqualTo(VISIT_CODE);
        softly.assertThat(rest.getWorkDone()).isTrue();
        softly.assertThat(rest.getWorkDoneVia()).isEqualTo(DecisionChannelRest.APP);
        softly.assertThat(rest.getQualityOk()).isTrue();
        softly.assertThat(rest.getQualityVia()).isEqualTo(DecisionChannelRest.APP);
        softly.assertThat(rest.getCancelledAt()).isNull();
    }

    @Test
    void testToRest_givenContractorViewOfCancelledAssignment_shouldLeaveClientAndCodeEmpty(final SoftAssertions softly) {
        // when
        final var rest = mapper.toRest(assignment(AssignmentStatus.CANCELLED).forContractor());

        // then
        softly.assertThat(rest.getClient()).isNull();
        softly.assertThat(rest.getVisitCode()).isNull();
        softly.assertThat(rest.getCancelReason()).isNotNull();
    }
}
