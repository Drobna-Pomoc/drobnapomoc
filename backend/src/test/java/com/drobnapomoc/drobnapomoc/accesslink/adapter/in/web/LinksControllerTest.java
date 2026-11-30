package com.drobnapomoc.drobnapomoc.accesslink.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.accesslink.application.port.in.VerifyAccessLinkUseCase;
import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessGrant;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import com.drobnapomoc.drobnapomoc.api.LinksApi;
import com.drobnapomoc.drobnapomoc.api.LinksApiController;
import com.drobnapomoc.drobnapomoc.api.model.LinkPurposeRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkRest;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@WebMvcTest(LinksApiController.class)
@Import({LinksApiDelegateImpl.class, AccessLinkWebMapperImpl.class, AccessLinkExceptionHandler.class})
class LinksControllerTest extends BaseControllerTest {

    private static final String LINK_PATH = BASE_PATH + LinksApi.PATH_GET_LINK;
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final Instant EXPIRES_AT = Instant.parse("2026-12-15T12:00:00Z");

    @MockitoBean
    private VerifyAccessLinkUseCase verifyUseCase;

    @Test
    void testGetLink_givenUsableTokenWithoutSession_shouldReturnPurpose(final SoftAssertions softly)
            throws IOException {
        // given
        given(verifyUseCase.resolve(TOKEN))
                .willReturn(new AccessGrant(7L, TokenPurpose.REVIEW_OFFERS, 2L, null, null, EXPIRES_AT));

        // when
        final var result = getAnonymous(LINK_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        final var link = body(result, LinkRest.class);
        softly.assertThat(link.getPurpose()).isEqualTo(LinkPurposeRest.REVIEW_OFFERS);
        softly.assertThat(link.getServiceRequestId()).isEqualTo(2L);
        softly.assertThat(link.getCaregiverLinkId()).isNull();
        softly.assertThat(link.getExpiresAt().toInstant()).isEqualTo(EXPIRES_AT);
        softly.assertThat(link.getExpiresAt().getOffset()).isEqualTo(ZoneOffset.UTC);
    }

    @Test
    void testGetLink_givenCaregiverTokenWithoutSession_shouldReturnCaregiverLinkId(final SoftAssertions softly)
            throws IOException {
        // given
        given(verifyUseCase.resolve(TOKEN))
                .willReturn(new AccessGrant(8L, TokenPurpose.CONFIRM_CAREGIVER, null, null, 42L, EXPIRES_AT));

        // when
        final var result = getAnonymous(LINK_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        final var link = body(result, LinkRest.class);
        softly.assertThat(link.getPurpose()).isEqualTo(LinkPurposeRest.CONFIRM_CAREGIVER);
        softly.assertThat(link.getServiceRequestId()).isNull();
        softly.assertThat(link.getCaregiverLinkId()).isEqualTo(42L);
        softly.assertThat(json(result)).doesNotContain("\"serviceRequestId\"");
    }

    @Test
    void testGetLink_givenMalformedToken_shouldReturnBadRequest() {
        // when
        final var result = getAnonymous(LINK_PATH, "abc");

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void testGetLink_givenUnknownToken_shouldReturnNotFound(final SoftAssertions softly) throws IOException {
        // given
        given(verifyUseCase.resolve(TOKEN)).willThrow(new AccessLinkNotFoundException());

        // when
        final var result = getAnonymous(LINK_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(result).getCode()).isEqualTo("NOT_FOUND");
    }

    @Test
    void testGetLink_givenExpiredToken_shouldReturnGone(final SoftAssertions softly) throws IOException {
        // given
        given(verifyUseCase.resolve(TOKEN)).willThrow(new AccessLinkExpiredException());

        // when
        final var result = getAnonymous(LINK_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.GONE);
        softly.assertThat(error(result).getCode()).isEqualTo("LINK_EXPIRED");
    }
}
