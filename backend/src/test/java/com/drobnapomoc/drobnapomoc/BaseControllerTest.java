package com.drobnapomoc.drobnapomoc;

import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.security.AccountUserDetails;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.security.RestAccessDeniedHandler;
import com.drobnapomoc.drobnapomoc.shared.security.RestAuthenticationEntryPoint;
import com.drobnapomoc.drobnapomoc.shared.security.SecurityConfig;
import com.drobnapomoc.drobnapomoc.shared.web.GlobalExceptionHandler;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Objects;
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

@ExtendWith(SoftAssertionsExtension.class)
@Import({
        SecurityConfig.class,
        CurrentUser.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        GlobalExceptionHandler.class
})
public abstract class BaseControllerTest {

    protected static final long USER_ID = 1L;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void keepTestUserThroughAccountRefresh() {
        given(userDetailsService.loadUserByUsername(any())).willAnswer(invocation ->
                Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getPrincipal());
    }

    protected static final String BASE_PATH = TestApiPaths.BASE_PATH;

    @Autowired
    protected MockMvcTester mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    protected static RequestPostProcessor loggedInAs(final AccountRole role) {
        return user(new AccountUserDetails(USER_ID, "user@example.com", "", true, Set.of(role)));
    }

    /** Logged-in {@code GET}. */
    protected MvcTestResult getAs(final String path, final AccountRole role, final Object... uriVariables) {
        return mockMvc.get()
                .uri(path, uriVariables)
                .with(loggedInAs(role))
                .exchange();
    }

    /** Logged-in {@code POST} with a CSRF token and a JSON body. */
    protected MvcTestResult postJson(
            final String path,
            final AccountRole role,
            final Resource body,
            final Object... uriVariables
    ) throws IOException {
        return mockMvc.post()
                .uri(path, uriVariables)
                .with(loggedInAs(role))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body.getContentAsByteArray())
                .exchange();
    }

    /** Logged-in {@code PUT} with a CSRF token and a JSON body. */
    protected MvcTestResult putJson(
            final String path,
            final AccountRole role,
            final Resource body,
            final Object... uriVariables
    ) throws IOException {
        return mockMvc.put()
                .uri(path, uriVariables)
                .with(loggedInAs(role))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body.getContentAsByteArray())
                .exchange();
    }

    /** Logged-in {@code POST} action with a CSRF token and no body. */
    protected MvcTestResult postAction(final String path, final AccountRole role, final Object... uriVariables) {
        return mockMvc.post()
                .uri(path, uriVariables)
                .with(loggedInAs(role))
                .with(csrf())
                .exchange();
    }

    protected MvcTestResult getAnonymous(final String path, final Object... uriVariables) {
        return mockMvc.get()
                .uri(path, uriVariables)
                .exchange();
    }

    protected MvcTestResult postJsonAnonymous(
            final String path,
            final Resource body,
            final Object... uriVariables
    ) throws IOException {
        return mockMvc.post()
                .uri(path, uriVariables)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body.getContentAsByteArray())
                .exchange();
    }

    protected MvcTestResult postActionAnonymous(final String path, final Object... uriVariables) {
        return mockMvc.post()
                .uri(path, uriVariables)
                .with(csrf())
                .exchange();
    }

    /** Logged-in {@code DELETE} action with a CSRF token. */
    protected MvcTestResult deleteAction(final String path, final AccountRole role, final Object... uriVariables) {
        return mockMvc.delete()
                .uri(path, uriVariables)
                .with(loggedInAs(role))
                .with(csrf())
                .exchange();
    }

    protected static HttpStatus status(final MvcTestResult result) {
        return HttpStatus.valueOf(result.getResponse().getStatus());
    }

    protected static String json(final MvcTestResult result) throws IOException {
        return result.getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    protected <T> T body(final MvcTestResult result, final Class<T> type) throws IOException {
        return objectMapper.readValue(json(result), type);
    }

    protected ErrorResponseRest error(final MvcTestResult result) throws IOException {
        return body(result, ErrorResponseRest.class);
    }
}
