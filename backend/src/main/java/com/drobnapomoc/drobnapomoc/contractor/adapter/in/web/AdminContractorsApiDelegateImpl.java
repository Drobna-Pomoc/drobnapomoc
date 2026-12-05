package com.drobnapomoc.drobnapomoc.contractor.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminContractorsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.AdminContractorProfileListRest;
import com.drobnapomoc.drobnapomoc.api.model.AdminContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorVerificationStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.RejectContractorInputRest;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ApproveContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.GetContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.ListContractorProfilesUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.RejectContractorUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.SuspendContractorUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class AdminContractorsApiDelegateImpl implements AdminContractorsApiDelegate {

    private final ListContractorProfilesUseCase listUseCase;
    private final CurrentUser currentUser;
    private final GetContractorProfileUseCase getUseCase;
    private final ApproveContractorUseCase approveUseCase;
    private final RejectContractorUseCase rejectUseCase;
    private final SuspendContractorUseCase suspendUseCase;
    private final ContractorWebMapper mapper;

    @Override
    public ResponseEntity<AdminContractorProfileListRest> listContractorProfiles(
            final @Nullable ContractorVerificationStatusRest status,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var result = listUseCase.listAll(mapper.toDomain(status), Pagination.request(page, size));
        return ResponseEntity.ok(new AdminContractorProfileListRest(mapper.toAdminListRest(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<AdminContractorProfileRest> getContractorProfile(
            final Long accountId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getUseCase.get(accountId)));
    }

    @Override
    public ResponseEntity<AdminContractorProfileRest> approveContractor(
            final Long accountId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(approveUseCase.approve(currentUser.id(), accountId)));
    }

    @Override
    public ResponseEntity<AdminContractorProfileRest> rejectContractor(
            final Long accountId,
            final RejectContractorInputRest rejectContractorInputRest,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(rejectUseCase.reject(currentUser.id(), accountId, rejectContractorInputRest.getReason())));
    }

    @Override
    public ResponseEntity<AdminContractorProfileRest> suspendContractor(
            final Long accountId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(suspendUseCase.suspend(currentUser.id(), accountId)));
    }
}
