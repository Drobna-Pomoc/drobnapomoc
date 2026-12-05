package com.drobnapomoc.drobnapomoc.contractor.application.port.in;

import com.drobnapomoc.drobnapomoc.contractor.application.command.UpdateContractorProfileCommand;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;

public interface UpdateMyContractorProfileUseCase {

    ContractorProfile updateMine(long accountId, UpdateContractorProfileCommand command);
}
