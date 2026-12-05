package com.drobnapomoc.drobnapomoc.contractor.application.port.in;

import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;

public interface ApproveContractorUseCase {

    AdminContractorProfile approve(long verifierId, long accountId);
}
