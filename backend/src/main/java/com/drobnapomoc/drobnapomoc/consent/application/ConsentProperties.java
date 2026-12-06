package com.drobnapomoc.drobnapomoc.consent.application;

import com.drobnapomoc.drobnapomoc.consent.domain.ConsentPolicy;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.LocalDate;
import java.util.Objects;

@ConfigurationProperties("drobnapomoc.consent")
public record ConsentProperties(
        String policyVersion,
        LocalDate effectiveFrom,
        String dataProcessingClause,
        String caregiverRepresentationClause
) {

    public ConsentProperties {
        Objects.requireNonNull(policyVersion, "PolicyVersion cannot be null");
        Objects.requireNonNull(effectiveFrom, "EffectiveFrom cannot be null");
        Objects.requireNonNull(dataProcessingClause, "DataProcessingClause cannot be null");
        Objects.requireNonNull(caregiverRepresentationClause, "CaregiverRepresentationClause cannot be null");
    }

    public ConsentPolicy toPolicy() {
        return new ConsentPolicy(policyVersion, effectiveFrom, dataProcessingClause, caregiverRepresentationClause);
    }
}
