package com.drobnapomoc.drobnapomoc.consent.domain;

import java.time.LocalDate;
import java.util.Objects;

public record ConsentPolicy(
        String policyVersion,
        LocalDate effectiveFrom,
        String dataProcessingClause,
        String caregiverRepresentationClause
) {

    public ConsentPolicy {
        Objects.requireNonNull(policyVersion, "PolicyVersion cannot be null");
        Objects.requireNonNull(effectiveFrom, "EffectiveFrom cannot be null");
        Objects.requireNonNull(dataProcessingClause, "DataProcessingClause cannot be null");
        Objects.requireNonNull(caregiverRepresentationClause, "CaregiverRepresentationClause cannot be null");
    }
}
