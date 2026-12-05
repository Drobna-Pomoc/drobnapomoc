package com.drobnapomoc.drobnapomoc.shared.security;

import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import lombok.Getter;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.Set;
import java.util.stream.Collectors;

@Getter
public class AccountUserDetails extends User {

    private final long id;
    private final Set<AccountRole> roles;

    public AccountUserDetails(
            final long id,
            final String email,
            final String password,
            final boolean enabled,
            final Set<AccountRole> roles
    ) {
        super(email, password, enabled, true, true, true, roles.stream()
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role.name()))
                .collect(Collectors.toUnmodifiableSet()));
        this.id = id;
        this.roles = Set.copyOf(roles);
    }
}
