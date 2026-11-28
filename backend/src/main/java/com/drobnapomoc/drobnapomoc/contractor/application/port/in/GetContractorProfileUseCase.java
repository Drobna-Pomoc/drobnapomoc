package com.drobnapomoc.drobnapomoc.contractor.application.port.in;

import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;

public interface GetContractorProfileUseCase {

    AdminContractorProfile get(long accountId);
}
