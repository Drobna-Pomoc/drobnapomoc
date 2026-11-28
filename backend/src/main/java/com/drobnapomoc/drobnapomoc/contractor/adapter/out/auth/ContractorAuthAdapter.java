package com.drobnapomoc.drobnapomoc.contractor.adapter.out.auth;

import com.drobnapomoc.drobnapomoc.auth.application.port.in.GrantAccountRoleUseCase;
import com.drobnapomoc.drobnapomoc.contractor.application.port.out.ContractorAccountRolePort;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class ContractorAuthAdapter implements ContractorAccountRolePort {

    private final GrantAccountRoleUseCase grantAccountRoleUseCase;

    @Override
    public void grantContractorRole(final long accountId) {
        grantAccountRoleUseCase.grantRole(accountId, AccountRole.CONTRACTOR);
    }
}
