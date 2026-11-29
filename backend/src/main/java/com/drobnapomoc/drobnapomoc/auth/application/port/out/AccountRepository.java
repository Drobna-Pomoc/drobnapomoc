package com.drobnapomoc.drobnapomoc.auth.application.port.out;

import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;

import java.util.List;
import java.util.Optional;

public interface AccountRepository {

    Optional<Account> findById(long id);

    Optional<Account> findByEmail(String email);

    List<Long> findActiveIdsByPhone(String normalizedPhone);

    boolean existsByEmail(String email);

    long insert(Account account);

    boolean update(Account account);

    void grantRole(long accountId, AccountRole role);
}
