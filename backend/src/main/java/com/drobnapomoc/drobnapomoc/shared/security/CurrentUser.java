package com.drobnapomoc.drobnapomoc.shared.security;

import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class CurrentUser {

    public long id() {
        return findId().orElseThrow(() -> new AuthenticationCredentialsNotFoundException("No logged-in user"));
    }

    public Optional<Long> findId() {
        final var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof AccountUserDetails user
                ? Optional.of(user.getId())
                : Optional.empty();
    }
}
