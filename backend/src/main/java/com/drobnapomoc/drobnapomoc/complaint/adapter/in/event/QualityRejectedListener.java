package com.drobnapomoc.drobnapomoc.complaint.adapter.in.event;

import com.drobnapomoc.drobnapomoc.assignment.domain.event.QualityRejectedEvent;
import com.drobnapomoc.drobnapomoc.complaint.application.command.OpenComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.OpenComplaintUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Must stay synchronous: runs inside the P2 transaction, so a failure rolls the rejection back. */
@Component
@RequiredArgsConstructor
class QualityRejectedListener {

    private final OpenComplaintUseCase openComplaint;

    @EventListener
    void onQualityRejected(final QualityRejectedEvent event) {
        openComplaint.open(new OpenComplaintCommand(
                event.assignmentId(),
                event.openedBy(),
                event.description(),
                event.openedAt()
        ));
    }
}
