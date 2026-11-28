package com.drobnapomoc.drobnapomoc.offer.adapter.in.event;

import com.drobnapomoc.drobnapomoc.offer.application.port.in.CancelSubmittedOffersUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.event.ServiceRequestsClosedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class ServiceRequestsClosedListener {

    private final CancelSubmittedOffersUseCase cancelSubmittedOffers;

    @EventListener
    void onServiceRequestsClosed(final ServiceRequestsClosedEvent event) {
        cancelSubmittedOffers.cancelSubmittedForRequests(event.serviceRequestIds(), event.closedAt());
    }
}
