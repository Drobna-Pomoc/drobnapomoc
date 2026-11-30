package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.CaregiverLinksApi;
import com.drobnapomoc.drobnapomoc.api.CaregiverLinksApiController;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkCaregiverInvitationRest;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.AcceptCaregiverLinkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.GetLinkCaregiverInvitationUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RejectCaregiverLinkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkStateConflictException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;

import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_FIRST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_LAST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_PHONE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.LINK_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.clientLink;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@WebMvcTest(CaregiverLinksApiController.class)
@Import({
        CaregiverLinksApiDelegateImpl.class,
        CaregiverWebMapperImpl.class,
        CaregiverExceptionHandler.class
})
class CaregiverLinksControllerTest extends BaseControllerTest {

    private static final String GET_PATH = BASE_PATH + CaregiverLinksApi.PATH_GET_LINK_CAREGIVER_INVITATION;
    private static final String ACCEPT_PATH = BASE_PATH + CaregiverLinksApi.PATH_ACCEPT_CAREGIVER_LINK_THROUGH_LINK;
    private static final String REJECT_PATH = BASE_PATH + CaregiverLinksApi.PATH_REJECT_CAREGIVER_LINK_THROUGH_LINK;
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";

    @MockitoBean
    private GetLinkCaregiverInvitationUseCase getUseCase;

    @MockitoBean
    private AcceptCaregiverLinkThroughLinkUseCase acceptUseCase;

    @MockitoBean
    private RejectCaregiverLinkThroughLinkUseCase rejectUseCase;

    @Test
    void testGetLinkCaregiverInvitation_givenValidTokenWithoutSession_shouldReturnInvitationWithoutPhone(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(getUseCase.getForLink(TOKEN)).willReturn(clientLink(CaregiverLinkStatus.PENDING));

        // when
        final var result = getAnonymous(GET_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(json(result)).doesNotContain(CAREGIVER_PHONE, "\"decidedAt\"");
        final var invitation = body(result, LinkCaregiverInvitationRest.class);
        softly.assertThat(invitation.getId()).isEqualTo(LINK_ID);
        softly.assertThat(invitation.getStatus()).isEqualTo(CaregiverLinkStatusRest.PENDING);
        softly.assertThat(invitation.getCaregiverFirstName()).isEqualTo(CAREGIVER_FIRST_NAME);
        softly.assertThat(invitation.getCaregiverLastName()).isEqualTo(CAREGIVER_LAST_NAME);
    }

    @Test
    void testGetLinkCaregiverInvitation_givenUnknownOrExpiredToken_shouldReturnNotFoundOrGone(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(getUseCase.getForLink(TOKEN))
                .willThrow(new AccessLinkNotFoundException())
                .willThrow(new AccessLinkExpiredException());

        // when
        final var missing = getAnonymous(GET_PATH, TOKEN);
        final var expired = getAnonymous(GET_PATH, TOKEN);
        final var malformed = getAnonymous(GET_PATH, "short");

        // then
        softly.assertThat(status(missing)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(status(expired)).isEqualTo(HttpStatus.GONE);
        softly.assertThat(error(expired).getCode()).isEqualTo("LINK_EXPIRED");
        softly.assertThat(status(malformed)).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void testAcceptCaregiverLinkThroughLink_givenValidToken_shouldReturnActiveInvitation(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(acceptUseCase.acceptThroughLink(TOKEN)).willReturn(clientLink(CaregiverLinkStatus.ACTIVE));

        // when
        final var result = postActionAnonymous(ACCEPT_PATH, TOKEN);
        final var noCsrf = mockMvc.post().uri(ACCEPT_PATH, TOKEN).exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, LinkCaregiverInvitationRest.class).getStatus())
                .isEqualTo(CaregiverLinkStatusRest.ACTIVE);
        softly.assertThat(status(noCsrf)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testAcceptCaregiverLinkThroughLink_givenConflict_shouldReturnConflictWithCode(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(acceptUseCase.acceptThroughLink(TOKEN)).willThrow(
                new CaregiverLinkStateConflictException(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING));

        // when
        final var result = postActionAnonymous(ACCEPT_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error(result).getCode()).isEqualTo("CAREGIVER_LINK_STATE_CONFLICT");
    }

    @Test
    void testRejectCaregiverLinkThroughLink_givenValidAndExpiredToken_shouldReturnRejectedAndGone(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(rejectUseCase.rejectThroughLink(TOKEN))
                .willReturn(clientLink(CaregiverLinkStatus.REJECTED))
                .willThrow(new AccessLinkExpiredException());

        // when
        final var rejected = postActionAnonymous(REJECT_PATH, TOKEN);
        final var expired = postActionAnonymous(REJECT_PATH, TOKEN);

        // then
        softly.assertThat(status(rejected)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(rejected, LinkCaregiverInvitationRest.class).getStatus())
                .isEqualTo(CaregiverLinkStatusRest.REJECTED);
        assertThat(status(expired)).isEqualTo(HttpStatus.GONE);
    }
}
