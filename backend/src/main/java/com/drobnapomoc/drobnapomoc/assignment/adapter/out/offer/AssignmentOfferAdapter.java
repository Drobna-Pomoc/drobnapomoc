package com.drobnapomoc.drobnapomoc.assignment.adapter.out.offer;

import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentOfferPort;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.OfferForAssignmentUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
class AssignmentOfferAdapter implements AssignmentOfferPort {

    private final OfferForAssignmentUseCase offerForAssignment;

    @Override
    public boolean cancelAccepted(final long offerId, final Instant now) {
        return offerForAssignment.cancelAccepted(offerId, now);
    }
}
