package com.drobnapomoc.drobnapomoc.contractor.application.command;

import org.jspecify.annotations.Nullable;

import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

public record UpdateContractorProfileCommand(
        @Nullable String bio,
        Set<Long> categoryIds,
        Set<Long> districtIds
) {

    public UpdateContractorProfileCommand {
        categoryIds = Collections.unmodifiableSet(new LinkedHashSet<>(categoryIds));
        districtIds = Collections.unmodifiableSet(new LinkedHashSet<>(districtIds));
    }
}
