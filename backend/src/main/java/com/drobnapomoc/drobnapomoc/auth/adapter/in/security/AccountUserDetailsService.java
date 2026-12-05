package com.drobnapomoc.drobnapomoc.auth.adapter.in.security;

import com.drobnapomoc.drobnapomoc.auth.application.port.in.AccountLookupUseCase;
import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.shared.security.AccountUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
class AccountUserDetailsService implements UserDetailsService {

    private final AccountLookupUseCase accountLookup;

    @Override
    public UserDetails loadUserByUsername(final String email) {
        return accountLookup.findByEmail(email)
                .filter(account -> !account.isAnonymized())
                .map(AccountUserDetailsService::toUserDetails)
                .orElseThrow(() -> new UsernameNotFoundException("No account with this email"));
    }

    private static AccountUserDetails toUserDetails(final Account account) {
        return new AccountUserDetails(Objects.requireNonNull(account.id(), "Account must have an id"),
                account.email(), account.passwordHash(), !account.isSuspended(), account.roles());
    }
}
