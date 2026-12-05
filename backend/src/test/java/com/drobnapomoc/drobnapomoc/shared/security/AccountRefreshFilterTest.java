package com.drobnapomoc.drobnapomoc.shared.security;

import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.io.IOException;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class AccountRefreshFilterTest {

    private static final String EMAIL = "anna@example.com";

    @Mock
    private UserDetailsService userDetailsService;

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void testDoFilter_givenActiveAccount_shouldReplaceAuthenticationWithFreshRoles(final SoftAssertions softly) throws Exception {
        // given
        final var fresh = new AccountUserDetails(7L, EMAIL, "{bcrypt}hash", true, Set.of(AccountRole.CLIENT, AccountRole.CONTRACTOR));
        given(userDetailsService.loadUserByUsername(EMAIL)).willReturn(fresh);
        SecurityContextHolder.setContext(new SecurityContextImpl(sessionAuthentication()));
        final var seen = new AtomicReference<@Nullable Authentication>();

        // when
        new AccountRefreshFilter(userDetailsService).doFilter(new MockHttpServletRequest(), new MockHttpServletResponse(), capturing(seen));

        // then
        final var authentication = Objects.requireNonNull(seen.get());
        softly.assertThat(authentication.getPrincipal()).isSameAs(fresh);
        softly.assertThat(fresh.getPassword()).isNull();
        softly.assertThat(AuthorityUtils.authorityListToSet(authentication.getAuthorities()))
                .containsExactlyInAnyOrder("ROLE_CLIENT", "ROLE_CONTRACTOR");
    }

    @Test
    void testDoFilter_givenSuspendedAccount_shouldInvalidateSessionAndContinueAnonymous(final SoftAssertions softly) throws Exception {
        // given
        given(userDetailsService.loadUserByUsername(EMAIL))
                .willReturn(new AccountUserDetails(7L, EMAIL, "{bcrypt}hash", false, Set.of(AccountRole.CLIENT)));
        SecurityContextHolder.setContext(new SecurityContextImpl(sessionAuthentication()));
        final var session = new MockHttpSession();
        final var request = new MockHttpServletRequest();
        request.setSession(session);
        final var seen = new AtomicReference<@Nullable Authentication>(sessionAuthentication());
        final var chain = capturing(seen);

        // when
        new AccountRefreshFilter(userDetailsService).doFilter(request, new MockHttpServletResponse(), chain);

        // then
        softly.assertThat(session.isInvalid()).isTrue();
        softly.assertThat(chain.getRequest()).isNotNull();
        softly.assertThat(seen.get()).isNull();
    }

    @Test
    void testDoFilter_givenDeletedAccount_shouldContinueAnonymous() throws Exception {
        // given
        given(userDetailsService.loadUserByUsername(EMAIL)).willThrow(new UsernameNotFoundException("gone"));
        SecurityContextHolder.setContext(new SecurityContextImpl(sessionAuthentication()));
        final var seen = new AtomicReference<@Nullable Authentication>(sessionAuthentication());

        // when
        new AccountRefreshFilter(userDetailsService).doFilter(new MockHttpServletRequest(), new MockHttpServletResponse(), capturing(seen));

        // then
        assertThat(seen.get()).isNull();
    }

    @Test
    void testDoFilter_givenAnonymousRequest_shouldNotLoadAccount() throws Exception {
        // given
        SecurityContextHolder.setContext(new SecurityContextImpl(new AnonymousAuthenticationToken(
                "key", "anonymousUser", AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS"))));
        final var chain = new MockFilterChain();

        // when
        new AccountRefreshFilter(userDetailsService).doFilter(new MockHttpServletRequest(), new MockHttpServletResponse(), chain);

        // then
        verifyNoInteractions(userDetailsService);
        assertThat(chain.getRequest()).isNotNull();
    }

    private static Authentication sessionAuthentication() {
        final var user = User.withUsername(EMAIL).password("").roles("CLIENT").build();
        return UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities());
    }

    private static MockFilterChain capturing(final AtomicReference<@Nullable Authentication> seen) {
        return new MockFilterChain() {
            @Override
            public void doFilter(final ServletRequest request, final ServletResponse response) throws IOException, ServletException {
                super.doFilter(request, response);
                seen.set(SecurityContextHolder.getContext().getAuthentication());
            }
        };
    }
}
