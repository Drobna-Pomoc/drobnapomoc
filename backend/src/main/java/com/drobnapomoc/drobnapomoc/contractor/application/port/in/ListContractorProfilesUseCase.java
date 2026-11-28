package com.drobnapomoc.drobnapomoc.contractor.application.port.in;

import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ListContractorProfilesUseCase {

    List<AdminContractorProfile> listAll(@Nullable ContractorVerificationStatus status);
}
