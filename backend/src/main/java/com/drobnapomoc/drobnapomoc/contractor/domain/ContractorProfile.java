package com.drobnapomoc.drobnapomoc.contractor.domain;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

public record ContractorProfile(
        long accountId,
        ContractorVerificationStatus verificationStatus,
        @Nullable String bio,
        @Nullable String applicationNote,
        @Nullable String rejectionReason,
        @Nullable Long verifiedBy,
        @Nullable Instant verifiedAt,
        Instant submittedAt,
        Set<Long> categoryIds,
        Set<Long> districtIds
) {

    public ContractorProfile {
        categoryIds = Collections.unmodifiableSet(new LinkedHashSet<>(categoryIds));
        districtIds = Collections.unmodifiableSet(new LinkedHashSet<>(districtIds));
    }

    public boolean isApproved() {
        return verificationStatus == ContractorVerificationStatus.APPROVED;
    }

    public boolean canBeApproved() {
        return verificationStatus == ContractorVerificationStatus.PENDING
                || verificationStatus == ContractorVerificationStatus.SUSPENDED;
    }

    public boolean canBeRejected() {
        return verificationStatus == ContractorVerificationStatus.PENDING;
    }

    public boolean canBeSuspended() {
        return verificationStatus == ContractorVerificationStatus.APPROVED;
    }

    public boolean canResubmit() {
        return verificationStatus == ContractorVerificationStatus.REJECTED;
    }

    public ContractorProfile withSelections(final Set<Long> categories, final Set<Long> districts) {
        return new ContractorProfile(
                accountId,
                verificationStatus,
                bio,
                applicationNote,
                rejectionReason,
                verifiedBy,
                verifiedAt,
                submittedAt,
                categories,
                districts
        );
    }
}
