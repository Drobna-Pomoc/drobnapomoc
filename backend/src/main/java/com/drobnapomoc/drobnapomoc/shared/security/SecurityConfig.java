package com.drobnapomoc.drobnapomoc.shared.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.authentication.AccountStatusUserDetailsChecker;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.AuthenticationEntryPointFailureHandler;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private static final String LOGIN_PATH = "/v1/auth/login";
    private static final String LOGOUT_PATH = "/v1/auth/logout";

    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final RestAccessDeniedHandler accessDeniedHandler;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            final UserDetailsService userDetailsService,
            final PasswordEncoder passwordEncoder
    ) {
        final var provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        provider.setPreAuthenticationChecks(user -> { });
        provider.setPostAuthenticationChecks(new AccountStatusUserDetailsChecker());
        return provider;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(final HttpSecurity http, final UserDetailsService userDetailsService) {
        http
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .csrf(CsrfConfigurer::spa)
                .formLogin(login -> login
                        .loginPage(LOGIN_PATH)
                        .usernameParameter("email")
                        .passwordParameter("password")
                        .successHandler((request, response, authentication) -> response.setStatus(HttpStatus.NO_CONTENT.value()))
                        .failureHandler(new AuthenticationEntryPointFailureHandler(authenticationEntryPoint))
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl(LOGOUT_PATH)
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .addFilterBefore(new AccountRefreshFilter(userDetailsService), AnonymousAuthenticationFilter.class)
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler)
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/v1/auth/register", "/v1/auth/login", "/v1/auth/logout").permitAll()
                        .requestMatchers(HttpMethod.GET, "/v1/cities", "/v1/service-categories").permitAll()
                        .requestMatchers(HttpMethod.GET, "/v1/consents/policy").permitAll()
                        .requestMatchers(HttpMethod.GET, "/v1/consents/mine").authenticated()
                        .requestMatchers(HttpMethod.POST, "/v1/service-requests").permitAll()
                        .requestMatchers(HttpMethod.GET, "/v1/service-requests/mine", "/v1/service-requests/mine/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/v1/service-requests/mine/*/offers/*/accept", "/v1/service-requests/mine/*/offers/*/reject").authenticated()
                        .requestMatchers(HttpMethod.POST, "/v1/service-requests/mine/*/assignment/*").authenticated()
                        .requestMatchers(HttpMethod.POST, "/v1/service-requests/mine/*/cancel").authenticated()
                        .requestMatchers(HttpMethod.GET, "/v1/service-requests", "/v1/service-requests/*").hasRole("CONTRACTOR")
                        .requestMatchers(HttpMethod.POST, "/v1/service-requests/*/offers").hasRole("CONTRACTOR")
                        .requestMatchers("/v1/offers/mine", "/v1/offers/mine/**").hasRole("CONTRACTOR")
                        .requestMatchers("/v1/contractors/me", "/v1/contractors/me/**").authenticated()
                        .requestMatchers("/v1/caregivers/me", "/v1/caregivers/me/**").hasRole("CAREGIVER")
                        .requestMatchers("/v1/clients/me", "/v1/clients/me/**").authenticated()
                        .requestMatchers("/v1/assignments/mine", "/v1/assignments/mine/**").hasRole("CONTRACTOR")
                        .requestMatchers("/v1/admin/**").hasAnyRole("CONSULTANT", "ADMIN")
                        .requestMatchers("/v1/links/**").permitAll()
                        .anyRequest().authenticated()
                );

        return http.build();
    }
}
