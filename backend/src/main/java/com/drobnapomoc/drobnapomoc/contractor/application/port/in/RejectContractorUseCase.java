package com.drobnapomoc.drobnapomoc.contractor.application.port.in;

import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;

public interface RejectContractorUseCase {

    AdminContractorProfile reject(long verifierId, long accountId, String reason);
}
