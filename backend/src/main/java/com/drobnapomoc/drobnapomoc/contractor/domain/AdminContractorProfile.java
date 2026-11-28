package com.drobnapomoc.drobnapomoc.contractor.domain;

import java.util.Set;

public record AdminContractorProfile(
        ContractorAccount account,
        ContractorProfile profile
) {

    public AdminContractorProfile withSelections(final Set<Long> categories, final Set<Long> districts) {
        return new AdminContractorProfile(account, profile.withSelections(categories, districts));
    }
}
