package com.drobnapomoc.drobnapomoc.contractor.application.port.in;

import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;

public interface GetMyContractorProfileUseCase {

    ContractorProfile getMine(long accountId);
}
