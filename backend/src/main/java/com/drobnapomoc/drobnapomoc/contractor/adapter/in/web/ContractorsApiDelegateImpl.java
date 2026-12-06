package com.drobnapomoc.drobnapomoc.contractor.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ContractorsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.ContractorApplicationInputRest;
import com.drobnapomoc.drobnapomoc.api.model.ContractorProfileRest;
import com.drobnapomoc.drobnapomoc.api.model.UpdateContractorProfileInputRest;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.GetMyContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.SubmitContractorApplicationUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.in.UpdateMyContractorProfileUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class ContractorsApiDelegateImpl implements ContractorsApiDelegate {

    private final SubmitContractorApplicationUseCase submitApplicationUseCase;
    private final CurrentUser currentUser;
    private final GetMyContractorProfileUseCase getMyProfileUseCase;
    private final UpdateMyContractorProfileUseCase updateMyProfileUseCase;
    private final ContractorWebMapper mapper;

    @Override
    public ResponseEntity<ContractorProfileRest> submitContractorApplication(
            final ContractorApplicationInputRest contractorApplicationInputRest,
            final HttpServletRequest servletRequest
    ) {
        final var profile = submitApplicationUseCase.submitApplication(currentUser.id(), mapper.toCommand(contractorApplicationInputRest));
        return ResponseEntity.status(HttpStatus.CREATED).body(mapper.toRest(profile));
    }

    @Override
    public ResponseEntity<ContractorProfileRest> getMyContractorProfile(final HttpServletRequest servletRequest) {
        return ResponseEntity.ok(mapper.toRest(getMyProfileUseCase.getMine(currentUser.id())));
    }

    @Override
    public ResponseEntity<ContractorProfileRest> updateMyContractorProfile(
            final UpdateContractorProfileInputRest updateContractorProfileInputRest,
            final HttpServletRequest servletRequest
    ) {
        final var profile = updateMyProfileUseCase.updateMine(currentUser.id(), mapper.toCommand(updateContractorProfileInputRest));
        return ResponseEntity.ok(mapper.toRest(profile));
    }
}
