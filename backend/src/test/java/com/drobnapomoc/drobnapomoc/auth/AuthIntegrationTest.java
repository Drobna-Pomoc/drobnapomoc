package com.drobnapomoc.drobnapomoc.auth;

import com.drobnapomoc.drobnapomoc.BaseIntegrationTest;
import com.drobnapomoc.drobnapomoc.api.AdminContractorsApi;
import com.drobnapomoc.drobnapomoc.api.AuthenticationApi;
import com.drobnapomoc.drobnapomoc.api.ContractorServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorsApi;
import com.drobnapomoc.drobnapomoc.api.model.AccountRoleRest;
import com.drobnapomoc.drobnapomoc.api.model.CurrentUserRest;
import com.drobnapomoc.drobnapomoc.api.model.ErrorResponseRest;
import com.drobnapomoc.drobnapomoc.api.model.RegisterInputRest;
import com.drobnapomoc.drobnapomoc.auth.application.port.out.AccountRepository;
import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.auth.domain.AccountStatus;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.client.RestTestClient;

import java.io.IOException;
import java.util.Objects;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class AuthIntegrationTest extends BaseIntegrationTest {

    private static final String REGISTER_PATH = BASE_PATH + AuthenticationApi.PATH_REGISTER;
    private static final String LOGOUT_PATH = BASE_PATH + AuthenticationApi.PATH_LOGOUT;
    private static final String ME_PATH = BASE_PATH + AuthenticationApi.PATH_GET_CURRENT_USER;
    private static final String APPLICATION_PATH = BASE_PATH + ContractorsApi.PATH_SUBMIT_CONTRACTOR_APPLICATION;
    private static final String ADMIN_APPROVE_PATH = BASE_PATH + AdminContractorsApi.PATH_APPROVE_CONTRACTOR;
    private static final String OPEN_PATH = BASE_PATH + ContractorServiceRequestsApi.PATH_LIST_OPEN_SERVICE_REQUESTS;
    private static final String PHRASE = "Zielony-Rower-42";
    private static final String WRONG_PHRASE = "Niebieski-Rower-42";
    private static final String CONSULTANT_EMAIL = "seed.consultant@example.com";
    private static final String XSRF_HEADER = "X-XSRF-TOKEN";

    @Autowired
    private AccountRepository accountRepository;

    @Value("classpath:json/contractor/application/valid.json")
    private Resource validApplicationBody;

    @Test
    void testRegister_givenMixedCaseEmail_shouldReturnNormalizedUserWithoutSession(final SoftAssertions softly) {
        // given
        final var anonymous = anonymousBrowser();
        final var email = UUID.randomUUID() + "@Example.COM";

        // when
        final var result = register(anonymous, email)
                .expectStatus().isCreated()
                .expectBody(CurrentUserRest.class)
                .returnResult();

        // then
        final var user = Objects.requireNonNull(result.getResponseBody());
        softly.assertThat(user.getEmail()).isEqualTo(email.toLowerCase());
        softly.assertThat(user.getRoles()).containsExactlyInAnyOrder(AccountRoleRest.CLIENT, AccountRoleRest.CAREGIVER);
        softly.assertThat(result.getResponseHeaders().getOrEmpty(HttpHeaders.SET_COOKIE))
                .noneMatch(cookie -> cookie.startsWith(SESSION_COOKIE + "="));
    }

    @Test
    void testRegister_givenNoCsrfToken_shouldReturnForbidden() {
        // when
        final var error = Objects.requireNonNull(restTestClient.post().uri(REGISTER_PATH)
                .contentType(MediaType.APPLICATION_JSON)
                .body(registerInput(UUID.randomUUID() + "@example.com"))
                .exchange()
                .expectStatus().isForbidden()
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());

        // then
        assertThat(error.getCode()).isEqualTo("CSRF_INVALID");
    }

    @Test
    void testRegister_givenEmailTakenInOtherCase_shouldReturnConflict() {
        // given
        final var email = UUID.randomUUID() + "@example.com";
        registeredUser(email);

        // when
        final var error = Objects.requireNonNull(register(anonymousBrowser(), email.toUpperCase())
                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());

        // then
        assertThat(error.getCode()).isEqualTo("EMAIL_TAKEN");
    }

    @Test
    void testLogin_givenValidCredentials_shouldReturnNoContentAndSession() {
        // given
        final var email = UUID.randomUUID() + "@example.com";
        registeredUser(email);

        // when
        final var login = login(anonymousBrowser(), email.toUpperCase(), PHRASE)
                .expectStatus().isNoContent()
                .expectBody().returnResult();

        // then
        final var session = cookieValue(login.getResponseHeaders().getOrEmpty(HttpHeaders.SET_COOKIE), SESSION_COOKIE);
        restTestClient.get().uri(ME_PATH)
                .header(HttpHeaders.COOKIE, SESSION_COOKIE + "=" + session)
                .exchange()
                .expectStatus().isOk()
                .expectBody(CurrentUserRest.class)
                .value(user -> assertThat(Objects.requireNonNull(user).getEmail()).isEqualTo(email));
    }

    @Test
    void testLogin_givenExistingSession_shouldIssueNewSessionId() {
        // given
        final var email = UUID.randomUUID() + "@example.com";
        final var user = registeredUser(email);

        // when
        final var login = login(user.browser(), email, PHRASE)
                .expectStatus().isNoContent()
                .expectBody().returnResult();

        // then
        assertThat(cookieValue(login.getResponseHeaders().getOrEmpty(HttpHeaders.SET_COOKIE), SESSION_COOKIE))
                .isNotEqualTo(user.browser().session());
    }

    @Test
    void testLogin_givenWrongPassword_shouldReturnInvalidCredentials() {
        // given
        final var email = UUID.randomUUID() + "@example.com";
        registeredUser(email);

        // when
        final var error = loginError(email, WRONG_PHRASE, HttpStatus.UNAUTHORIZED);

        // then
        assertThat(error.getCode()).isEqualTo("INVALID_CREDENTIALS");
    }

    @Test
    void testLogin_givenSuspendedAccountAndWrongPassword_shouldReturnInvalidCredentials() {
        // given
        final var email = UUID.randomUUID() + "@example.com";
        registeredUser(email);
        suspend(email);

        // when
        final var error = loginError(email, WRONG_PHRASE, HttpStatus.UNAUTHORIZED);

        // then
        assertThat(error.getCode()).isEqualTo("INVALID_CREDENTIALS");
    }

    @Test
    void testLogin_givenSuspendedAccount_shouldReturnAccountSuspended() {
        // given
        final var email = UUID.randomUUID() + "@example.com";
        registeredUser(email);
        suspend(email);

        // when
        final var error = loginError(email, PHRASE, HttpStatus.FORBIDDEN);

        // then
        assertThat(error.getCode()).isEqualTo("ACCOUNT_SUSPENDED");
    }

    @Test
    void testGetCurrentUser_givenAccountSuspendedDuringSession_shouldReturnUnauthorized(final SoftAssertions softly) {
        // given
        final var email = UUID.randomUUID() + "@example.com";
        final var user = registeredUser(email);
        suspend(email);

        // when
        final var first = Objects.requireNonNull(get(user.browser(), ME_PATH)
                .expectStatus().isUnauthorized()
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());
        final var second = Objects.requireNonNull(get(user.browser(), ME_PATH)
                .expectStatus().isUnauthorized()
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());

        // then
        softly.assertThat(first.getCode()).isEqualTo("UNAUTHENTICATED");
        softly.assertThat(second.getCode()).isEqualTo("UNAUTHENTICATED");
    }

    @Test
    void testListOpenServiceRequests_givenContractorApprovedDuringSession_shouldAllowWithoutNewLogin() throws IOException {
        // given
        final var applicant = registeredUser();
        final var consultant = loggedInAs(CONSULTANT_EMAIL, PHRASE);
        post(applicant.browser(), APPLICATION_PATH, validApplicationBody.getContentAsByteArray())
                .expectStatus().isCreated();
        get(applicant.browser(), OPEN_PATH).expectStatus().isForbidden();

        // when
        post(consultant, ADMIN_APPROVE_PATH, applicant.id()).expectStatus().isOk();

        // then
        get(applicant.browser(), OPEN_PATH).expectStatus().isOk();
    }

    @Test
    void testLogout_givenSession_shouldEndSession() {
        // given
        final var user = registeredUser();

        // when
        post(user.browser(), LOGOUT_PATH).expectStatus().isNoContent();

        // then
        get(user.browser(), ME_PATH).expectStatus().isUnauthorized();
    }

    @Test
    void testLogout_givenNoSession_shouldReturnNoContent() {
        // when, then
        post(anonymousBrowser(), LOGOUT_PATH).expectStatus().isNoContent();
    }

    private RestTestClient.ResponseSpec register(final Browser browser, final String email) {
        return restTestClient.post().uri(REGISTER_PATH)
                .header(HttpHeaders.COOKIE, browser.cookieHeader())
                .header(XSRF_HEADER, browser.xsrf())
                .contentType(MediaType.APPLICATION_JSON)
                .body(registerInput(email))
                .exchange();
    }

    private ErrorResponseRest loginError(final String email, final String phrase, final HttpStatus status) {
        return Objects.requireNonNull(login(anonymousBrowser(), email, phrase)
                .expectStatus().isEqualTo(status)
                .expectBody(ErrorResponseRest.class)
                .returnResult()
                .getResponseBody());
    }

    private void suspend(final String email) {
        final var account = accountRepository.findByEmail(email).orElseThrow();
        accountRepository.update(new Account(account.id(), account.email(), account.passwordHash(), account.firstName(),
                account.lastName(), account.phone(), AccountStatus.SUSPENDED, account.roles(), account.createdAt(),
                account.anonymizedAt()));
    }

    private static RegisterInputRest registerInput(final String email) {
        return new RegisterInputRest(email, PHRASE, "Anna", "Kowalska", "+48123456789", true);
    }
}
