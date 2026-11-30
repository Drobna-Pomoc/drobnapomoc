package com.drobnapomoc.drobnapomoc.contractor.application.port.out;

import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorApplication;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Optional;
import java.util.Set;

public interface ContractorProfileRepository {

    Optional<ContractorProfile> findByAccountId(long accountId);

    Optional<AdminContractorProfile> findAdminByAccountId(long accountId);

    Page<AdminContractorProfile> findAllAdmin(@Nullable ContractorVerificationStatus status, PageRequest page);

    ContractorProfile createApplication(ContractorApplication application);

    boolean resubmitApplication(ContractorApplication application);

    ContractorProfile updateProfile(long accountId, @Nullable String bio, Set<Long> categoryIds, Set<Long> districtIds);

    boolean approve(long accountId, long verifiedBy, Instant verifiedAt);

    boolean reject(long accountId, String rejectionReason, long verifiedBy, Instant verifiedAt);

    boolean suspend(long accountId, long verifiedBy, Instant verifiedAt);

    boolean isApproved(long accountId);
}
