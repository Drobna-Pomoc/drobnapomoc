package com.drobnapomoc.drobnapomoc.contractor.application.port.in;

import com.drobnapomoc.drobnapomoc.contractor.application.command.SubmitContractorApplicationCommand;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;

public interface SubmitContractorApplicationUseCase {

    ContractorProfile submitApplication(SubmitContractorApplicationCommand command);
}
