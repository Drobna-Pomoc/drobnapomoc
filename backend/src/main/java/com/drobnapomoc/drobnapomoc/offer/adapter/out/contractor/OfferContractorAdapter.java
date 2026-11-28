package com.drobnapomoc.drobnapomoc.offer.adapter.out.contractor;

import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ContractorApprovalUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferContractorPort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class OfferContractorAdapter implements OfferContractorPort {

    private final ContractorApprovalUseCase contractorApproval;

    @Override
    public boolean isApproved(final long contractorId) {
        return contractorApproval.isApproved(contractorId);
    }
}
