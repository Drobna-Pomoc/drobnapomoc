package com.drobnapomoc.drobnapomoc.auth.application.port.in;

import com.drobnapomoc.drobnapomoc.auth.application.dto.AccountSummaryDto;

import java.util.Optional;

public interface AccountLookupUseCase {

    Optional<AccountSummaryDto> findById(long accountId);

    /**
     * Returns the account ID if and only if there is a single active account matching the given normalized phone number.
     */
    Optional<Long> findSingleActiveAccountIdByPhone(String normalizedPhone);
}
