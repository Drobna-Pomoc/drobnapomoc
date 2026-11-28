package com.drobnapomoc.drobnapomoc.complaint.adapter.in.event;

import com.drobnapomoc.drobnapomoc.assignment.domain.event.QualityRejectedEvent;
import com.drobnapomoc.drobnapomoc.complaint.application.command.OpenComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.OpenComplaintUseCase;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.ASSIGNMENT_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.DESCRIPTION;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.OPENED_AT;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.OPENED_BY;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.REQUEST_ID;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class QualityRejectedListenerTest {

    @Mock
    private OpenComplaintUseCase openComplaint;

    @InjectMocks
    private QualityRejectedListener listener;

    @Test
    void testOnQualityRejected_givenEvent_shouldOpenComplaint() {
        // given
        final var event = new QualityRejectedEvent(ASSIGNMENT_ID, REQUEST_ID, OPENED_BY, DESCRIPTION, OPENED_AT);

        // when
        listener.onQualityRejected(event);

        // then
        then(openComplaint).should().open(new OpenComplaintCommand(ASSIGNMENT_ID, OPENED_BY, DESCRIPTION, OPENED_AT));
    }
}
