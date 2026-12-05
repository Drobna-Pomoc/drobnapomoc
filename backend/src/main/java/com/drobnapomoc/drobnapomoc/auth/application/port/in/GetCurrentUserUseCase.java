package com.drobnapomoc.drobnapomoc.auth.application.port.in;

import com.drobnapomoc.drobnapomoc.auth.domain.Account;

public interface GetCurrentUserUseCase {

    Account getCurrentUser(long accountId);
}
