package com.drobnapomoc.drobnapomoc.offer.adapter.out.servicerequest;

import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferServiceRequest;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferServiceRequestPort;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ServiceRequestForOfferUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Optional;

@Component
@RequiredArgsConstructor
class ServiceRequestModuleAdapter implements OfferServiceRequestPort {

    private final ServiceRequestForOfferUseCase serviceRequestForOffer;

    @Override
    public Optional<OfferServiceRequest> findRequest(final long serviceRequestId, final Instant now) {
        return serviceRequestForOffer.findForOffer(serviceRequestId)
                .map(view -> new OfferServiceRequest(view.id(), view.isOpen(now), view.createdBy()));
    }

    @Override
    public boolean canManageRequest(final long serviceRequestId, final long accountId) {
        return serviceRequestForOffer.canManageRequest(serviceRequestId, accountId);
    }

    @Override
    public boolean markAccepted(final long serviceRequestId, final Instant now) {
        return serviceRequestForOffer.markAccepted(serviceRequestId, now);
    }
}
