package com.drobnapomoc.drobnapomoc.auth.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AuthenticationApiController;
import com.drobnapomoc.drobnapomoc.api.model.AccountRoleRest;
import com.drobnapomoc.drobnapomoc.api.model.CurrentUserRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.RegisterInputRest;
import com.drobnapomoc.drobnapomoc.auth.application.command.RegisterUserCommand;
import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.auth.domain.AccountStatus;
import com.drobnapomoc.drobnapomoc.auth.application.port.in.GetCurrentUserUseCase;
import com.drobnapomoc.drobnapomoc.auth.application.port.in.RegisterUserUseCase;
import com.drobnapomoc.drobnapomoc.auth.domain.exception.AuthValidationException;
import com.drobnapomoc.drobnapomoc.auth.domain.exception.EmailAlreadyTakenException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.UnauthenticatedException;
import com.drobnapomoc.drobnapomoc.shared.security.AccountUserDetails;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.security.RestAccessDeniedHandler;
import com.drobnapomoc.drobnapomoc.shared.security.RestAuthenticationEntryPoint;
import com.drobnapomoc.drobnapomoc.shared.security.SecurityConfig;
import com.drobnapomoc.drobnapomoc.shared.web.GlobalExceptionHandler;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Objects;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

@ExtendWith(SoftAssertionsExtension.class)
@WebMvcTest(AuthenticationApiController.class)
@Import({
        AuthenticationApiDelegateImpl.class,
        AuthenticationControllerTest.MapperTestConfig.class,
        SecurityConfig.class,
        CurrentUser.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        AuthExceptionHandler.class,
        GlobalExceptionHandler.class
})
class AuthenticationControllerTest {

    private static final String REGISTER_PATH = "/v1/auth/register";
    private static final String ME_PATH = "/v1/auth/me";
    private static final String EMAIL = "anna.kowalska@example.com";
    private static final String VALID_PHRASE = "Zielony-Rower-42";
    private static final String FIRST_NAME = "Anna";
    private static final String LAST_NAME = "Kowalska";
    private static final String PHONE = "+48123456789";

    @TestConfiguration(proxyBeanMethods = false)
    static class MapperTestConfig {
        @Bean
        AuthWebMapper authWebMapper() {
            return Mappers.getMapper(AuthWebMapper.class);
        }
    }

    @Autowired
    private MockMvcTester mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private RegisterUserUseCase registerUserUseCase;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void keepTestUserThroughAccountRefresh() {
        given(userDetailsService.loadUserByUsername(any())).willAnswer(invocation ->
                Objects.requireNonNull(SecurityContextHolder.getContext().getAuthentication()).getPrincipal());
    }

    @MockitoBean
    private GetCurrentUserUseCase getCurrentUserUseCase;

    private static Account sampleUser() {
        return new Account(123L, EMAIL, "{bcrypt}hash", FIRST_NAME, LAST_NAME, PHONE, AccountStatus.ACTIVE,
                Set.of(AccountRole.CLIENT), null, null);
    }

    @Nested
    class RegisterEndpointTests {

        @Test
        void shouldRegisterAndReturnCreated(final SoftAssertions softly) {
            // given
            final var input = new RegisterInputRest(EMAIL, VALID_PHRASE, FIRST_NAME, LAST_NAME, PHONE, true);
            given(registerUserUseCase.register(any(RegisterUserCommand.class))).willReturn(sampleUser());

            // when
            final var result = mockMvc.post()
                    .uri(REGISTER_PATH)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(input))
                    .exchange();

            // then
            assertThat(result)
                    .hasStatus(HttpStatus.CREATED)
                    .bodyJson()
                    .convertTo(CurrentUserRest.class)
                    .satisfies(body -> {
                        softly.assertThat(body.getId()).isEqualTo(123L);
                        softly.assertThat(body.getEmail()).isEqualTo(EMAIL);
                        softly.assertThat(body.getFirstName()).isEqualTo(FIRST_NAME);
                        softly.assertThat(body.getLastName()).isEqualTo(LAST_NAME);
                        softly.assertThat(body.getPhone()).isEqualTo(PHONE);
                        softly.assertThat(body.getRoles()).containsExactly(AccountRoleRest.CLIENT);
                    });

            then(registerUserUseCase).should().register(
                    new RegisterUserCommand(EMAIL, VALID_PHRASE, FIRST_NAME, LAST_NAME, PHONE, true)
            );
        }

        @Test
        void shouldReturnUnprocessableEntityWhenConsentValidationFails(final SoftAssertions softly) {
            // given
            final var input = new RegisterInputRest(EMAIL, VALID_PHRASE, FIRST_NAME, LAST_NAME, PHONE, false);
            given(registerUserUseCase.register(any(RegisterUserCommand.class)))
                    .willThrow(new AuthValidationException(List.of(
                            new FieldViolation("dataProcessingConsent", "Wymagana jest zgoda."))));

            // when
            final var result = mockMvc.post()
                    .uri(REGISTER_PATH)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(input))
                    .exchange();

            // then
            assertThat(result)
                    .hasStatus(HttpStatus.UNPROCESSABLE_CONTENT)
                    .bodyJson()
                    .convertTo(ErrorResponseRest.class)
                    .satisfies(error -> {
                        softly.assertThat(error.getCode()).isEqualTo("VALIDATION_FAILED");
                        final var errors = Objects.requireNonNull(error.getErrors());
                        softly.assertThat(errors).hasSize(1);
                        softly.assertThat(errors.getFirst().getField()).isEqualTo("dataProcessingConsent");
                    });
        }

        @Test
        void shouldReturnConflictWhenEmailTaken(final SoftAssertions softly) {
            // given
            final var input = new RegisterInputRest(EMAIL, VALID_PHRASE, FIRST_NAME, LAST_NAME, PHONE, true);
            given(registerUserUseCase.register(any(RegisterUserCommand.class)))
                    .willThrow(new EmailAlreadyTakenException(EMAIL));

            // when
            final var result = mockMvc.post()
                    .uri(REGISTER_PATH)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(input))
                    .exchange();

            // then
            assertThat(result)
                    .hasStatus(HttpStatus.CONFLICT)
                    .bodyJson()
                    .convertTo(ErrorResponseRest.class)
                    .satisfies(error -> {
                        softly.assertThat(error.getCode()).isEqualTo("EMAIL_TAKEN");
                        softly.assertThat(error.getMessage()).isEqualTo("Konto z tym adresem email już istnieje.");
                    });
        }

        @Test
        void shouldReturnUnprocessableEntityWhenValidationFails(final SoftAssertions softly) {
            // given
            final var invalidInput = new RegisterInputRest(
                    "niepoprawny-email",
                    "krotkie",
                    "",
                    LAST_NAME,
                    "123",
                    true
            );

            // when
            final var result = mockMvc.post()
                    .uri(REGISTER_PATH)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(invalidInput))
                    .exchange();

            // then
            assertThat(result)
                    .hasStatus(HttpStatus.UNPROCESSABLE_CONTENT)
                    .bodyJson()
                    .convertTo(ErrorResponseRest.class)
                    .satisfies(error -> {
                        softly.assertThat(error.getCode()).isEqualTo("VALIDATION_FAILED");
                        softly.assertThat(error.getErrors()).isNotEmpty();
                    });

            then(registerUserUseCase).should(never()).register(any());
        }

        @Test
        void shouldReturnBadRequestWhenJsonIsMalformed() {
            // given
            final var malformedJson = "{ \"email\": ";

            // when
            final var result = mockMvc.post()
                    .uri(REGISTER_PATH)
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(malformedJson)
                    .exchange();

            // then
            assertThat(result)
                    .hasStatus(HttpStatus.BAD_REQUEST)
                    .bodyJson()
                    .convertTo(ErrorResponseRest.class)
                    .satisfies(error -> assertThat(error.getCode()).isEqualTo("MALFORMED_REQUEST"));
        }
    }

    @Nested
    class CurrentUserEndpointTests {

        @Test
        void shouldGetCurrentUserWhenAuthenticated(final SoftAssertions softly) {
            // given
            final var principal = new AccountUserDetails(123L, EMAIL, "", true, Set.of(AccountRole.CLIENT));
            given(getCurrentUserUseCase.getCurrentUser(123L)).willReturn(sampleUser());

            // when
            final var result = mockMvc.get()
                    .uri(ME_PATH)
                    .with(user(principal))
                    .exchange();

            // then
            assertThat(result)
                    .hasStatusOk()
                    .bodyJson()
                    .convertTo(CurrentUserRest.class)
                    .satisfies(body -> {
                        softly.assertThat(body.getId()).isEqualTo(123L);
                        softly.assertThat(body.getEmail()).isEqualTo(EMAIL);
                        softly.assertThat(body.getRoles()).containsExactly(AccountRoleRest.CLIENT);
                    });
        }

        @Test
        void shouldReturnUnauthorizedBySecurityFilterChainWhenAnonymous(final SoftAssertions softly) {
            // given
            // brak uwierzytelnionego użytkownika w żądaniu

            // when
            final var result = mockMvc.get()
                    .uri(ME_PATH)
                    .exchange();

            // then
            assertThat(result)
                    .hasStatus(HttpStatus.UNAUTHORIZED)
                    .bodyJson()
                    .convertTo(ErrorResponseRest.class)
                    .satisfies(error -> {
                        softly.assertThat(error.getCode()).isEqualTo("UNAUTHENTICATED");
                        softly.assertThat(error.getMessage()).isEqualTo("Wymagane zalogowanie.");
                    });

            then(getCurrentUserUseCase).shouldHaveNoInteractions();
        }

        @Test
        void shouldReturnUnauthorizedWhenUseCaseThrowsUnauthenticated() {
            // given
            final var principal = new AccountUserDetails(123L, EMAIL, "", true, Set.of(AccountRole.CLIENT));
            given(getCurrentUserUseCase.getCurrentUser(123L)).willThrow(new UnauthenticatedException());

            // when
            final var result = mockMvc.get()
                    .uri(ME_PATH)
                    .with(user(principal))
                    .exchange();

            // then
            assertThat(result)
                    .hasStatus(HttpStatus.UNAUTHORIZED)
                    .bodyJson()
                    .convertTo(ErrorResponseRest.class)
                    .satisfies(error -> assertThat(error.getCode()).isEqualTo("UNAUTHENTICATED"));
        }
    }
}
