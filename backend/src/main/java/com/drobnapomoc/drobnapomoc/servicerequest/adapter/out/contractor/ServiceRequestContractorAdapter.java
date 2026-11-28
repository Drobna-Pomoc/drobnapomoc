package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.contractor;

import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ContractorApprovalUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestContractorPort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class ServiceRequestContractorAdapter implements ServiceRequestContractorPort {

    private final ContractorApprovalUseCase contractorApproval;

    @Override
    public boolean isApproved(final long contractorId) {
        return contractorApproval.isApproved(contractorId);
    }
}
