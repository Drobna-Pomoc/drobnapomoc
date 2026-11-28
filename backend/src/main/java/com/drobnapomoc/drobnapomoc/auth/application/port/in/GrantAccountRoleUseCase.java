package com.drobnapomoc.drobnapomoc.auth.application.port.in;

import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;

public interface GrantAccountRoleUseCase {

    /** Grants a role to an existing account; idempotent when the account already holds it. */
    void grantRole(long accountId, AccountRole role);
}
