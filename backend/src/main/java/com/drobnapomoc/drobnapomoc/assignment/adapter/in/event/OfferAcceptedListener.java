package com.drobnapomoc.drobnapomoc.assignment.adapter.in.event;

import com.drobnapomoc.drobnapomoc.assignment.application.command.CreateAssignmentCommand;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CreateAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.offer.domain.event.OfferAcceptedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Creates the assignment for an accepted offer. Synchronous on purpose: it runs inside the accept transaction, so a
 * failure here rolls back the acceptance as well.
 */
@Component
@RequiredArgsConstructor
class OfferAcceptedListener {

    private final CreateAssignmentUseCase createAssignment;

    @EventListener
    void onOfferAccepted(final OfferAcceptedEvent event) {
        createAssignment.create(new CreateAssignmentCommand(
                event.offerId(),
                event.serviceRequestId(),
                event.contractorId(),
                event.priceMinor(),
                event.proposedStart(),
                event.acceptedAt()
        ));
    }
}
