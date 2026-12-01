package com.drobnapomoc.drobnapomoc;

import com.drobnapomoc.drobnapomoc.api.AuthenticationApi;
import com.drobnapomoc.drobnapomoc.api.model.CurrentUserRest;
import com.drobnapomoc.drobnapomoc.api.model.LoginInputRest;
import com.drobnapomoc.drobnapomoc.api.model.RegisterInputRest;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureRestTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.client.RestTestClient;

import java.util.List;
import java.util.Objects;
import java.util.UUID;


@ExtendWith(SoftAssertionsExtension.class)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureRestTestClient
@Import(TestcontainersConfiguration.class)
public abstract class BaseIntegrationTest {

    protected static final String BASE_PATH = TestApiPaths.BASE_PATH;

    private static final String REGISTER_PATH = BASE_PATH + AuthenticationApi.PATH_REGISTER;
    private static final String LOGIN_PATH = BASE_PATH + AuthenticationApi.PATH_LOGIN;
    private static final String ME_PATH = BASE_PATH + AuthenticationApi.PATH_GET_CURRENT_USER;
    private static final String SESSION_COOKIE = "SESSION";
    private static final String XSRF_COOKIE = "XSRF-TOKEN";
    private static final String XSRF_HEADER = "X-XSRF-TOKEN";

    @Autowired
    protected RestTestClient restTestClient;

    /** A visitor without a session; any API response, also a 401, gives them the CSRF cookie. */
    protected Browser anonymousBrowser() {
        final var response = restTestClient.get().uri(ME_PATH)
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody(String.class)
                .returnResult();
        return new Browser(null, cookieValue(response.getResponseHeaders().getOrEmpty(HttpHeaders.SET_COOKIE), XSRF_COOKIE));
    }

    /** Registers a new client with a unique e-mail and returns their logged-in browser. */
    protected RegisteredUser registeredUser() {
        return registeredUser(UUID.randomUUID() + "@example.com");
    }

    /** Registers a new client with the given e-mail and returns their logged-in browser. */
    protected RegisteredUser registeredUser(final String email) {
        return registeredUser(email, "+48123456789");
    }

    /** Registers a new client with the given e-mail and phone and returns their logged-in browser. */
    protected RegisteredUser registeredUser(final String email, final String phone) {
        final var registered = restTestClient.post().uri(REGISTER_PATH)
                .contentType(MediaType.APPLICATION_JSON)
                .body(new RegisterInputRest(email, "Zielony-Rower-42", "Anna", "Kowalska", phone, true))
                .exchange()
                .expectStatus().isCreated()
                .expectBody(CurrentUserRest.class)
                .returnResult();
        final var session = cookieValue(registered.getResponseHeaders().getOrEmpty(HttpHeaders.SET_COOKIE), SESSION_COOKIE);
        return new RegisteredUser(Objects.requireNonNull(registered.getResponseBody()).getId(), browserWithSession(session));
    }

    /** Logs into an existing seeded account and returns a browser with session and CSRF cookies. */
    protected Browser loggedInAs(final String email, final String phrase) {
        final var login = restTestClient.post().uri(LOGIN_PATH)
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginInputRest(email, phrase))
                .exchange()
                .expectStatus().isOk()
                .expectBody(CurrentUserRest.class)
                .returnResult();
        final var session = cookieValue(login.getResponseHeaders().getOrEmpty(HttpHeaders.SET_COOKIE), SESSION_COOKIE);
        return browserWithSession(session);
    }

    private Browser browserWithSession(final String session) {
        final var me = restTestClient.get().uri(ME_PATH)
                .header(HttpHeaders.COOKIE, SESSION_COOKIE + "=" + session)
                .exchange()
                .expectStatus().isOk()
                .expectBody(CurrentUserRest.class)
                .returnResult();
        final var xsrf = cookieValue(me.getResponseHeaders().getOrEmpty(HttpHeaders.SET_COOKIE), XSRF_COOKIE);
        return new Browser(session, xsrf);
    }

    protected RestTestClient.ResponseSpec get(final Browser browser, final String uri, final Object... uriVariables) {
        return restTestClient.get().uri(uri, uriVariables)
                .header(HttpHeaders.COOKIE, browser.cookieHeader())
                .exchange();
    }

    /** Sends a JSON body with the browser's cookies and its CSRF token. */
    protected RestTestClient.ResponseSpec post(final Browser browser, final String uri, final byte[] jsonBody, final Object... uriVariables) {
        return restTestClient.post().uri(uri, uriVariables)
                .header(HttpHeaders.COOKIE, browser.cookieHeader())
                .header(XSRF_HEADER, browser.xsrf())
                .contentType(MediaType.APPLICATION_JSON)
                .body(jsonBody)
                .exchange();
    }

    /** Sends an empty POST action with the browser's cookies and its CSRF token. */
    protected RestTestClient.ResponseSpec post(final Browser browser, final String uri, final Object... uriVariables) {
        return restTestClient.post().uri(uri, uriVariables)
                .header(HttpHeaders.COOKIE, browser.cookieHeader())
                .header(XSRF_HEADER, browser.xsrf())
                .exchange();
    }

    /** Sends a JSON PUT body with the browser's cookies and its CSRF token. */
    protected RestTestClient.ResponseSpec put(final Browser browser, final String uri, final byte[] jsonBody, final Object... uriVariables) {
        return restTestClient.put().uri(uri, uriVariables)
                .header(HttpHeaders.COOKIE, browser.cookieHeader())
                .header(XSRF_HEADER, browser.xsrf())
                .contentType(MediaType.APPLICATION_JSON)
                .body(jsonBody)
                .exchange();
    }

    /** Sends a DELETE request with the browser's cookies and its CSRF token. */
    protected RestTestClient.ResponseSpec delete(final Browser browser, final String uri, final Object... uriVariables) {
        return restTestClient.delete().uri(uri, uriVariables)
                .header(HttpHeaders.COOKIE, browser.cookieHeader())
                .header(XSRF_HEADER, browser.xsrf())
                .exchange();
    }

    private static String cookieValue(final List<String> setCookieHeaders, final String name) {
        return setCookieHeaders.stream()
                .filter(header -> header.startsWith(name + "="))
                .map(header -> header.substring(name.length() + 1).split(";", 2)[0])
                .findFirst()
                .orElseThrow(() -> new AssertionError("Brak ciasteczka " + name + " w " + setCookieHeaders));
    }

    /** Cookies of one browser: session (when logged in) and CSRF token. */
    protected record Browser(@Nullable String session, String xsrf) {

        String cookieHeader() {
            return (session != null ? SESSION_COOKIE + "=" + session + "; " : "") + XSRF_COOKIE + "=" + xsrf;
        }
    }

    protected record RegisteredUser(long id, Browser browser) {
    }
}
