package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.AssignmentLinksApi;
import com.drobnapomoc.drobnapomoc.api.AssignmentLinksApiController;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkAssignmentRest;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmQualityThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmWorkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetLinkAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkExpiredException;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.AccessLinkNotFoundException;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;

import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.assignment;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.finishedAssignment;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@WebMvcTest(AssignmentLinksApiController.class)
@Import({AssignmentLinksApiDelegateImpl.class, AssignmentWebMapperImpl.class, AssignmentExceptionHandler.class})
class AssignmentLinksControllerTest extends BaseControllerTest {

    private static final String GET_PATH = BASE_PATH + AssignmentLinksApi.PATH_GET_LINK_ASSIGNMENT;
    private static final String WORK_PATH = BASE_PATH + AssignmentLinksApi.PATH_CONFIRM_WORK_THROUGH_LINK;
    private static final String QUALITY_PATH = BASE_PATH + AssignmentLinksApi.PATH_CONFIRM_QUALITY_THROUGH_LINK;
    private static final String TOKEN = "q3Zt0bH8xg4E1hY2m9vKpLwR5sNcJdTfUaQeXiOyB7k";
    private static final String COMPLAINT_DESCRIPTION =
            "Kran nadal kapie po wymianie uszczelki, pod zlewem zbiera się woda.";

    @Value("classpath:json/assignment/work-confirmation/done.json")
    private Resource workDoneBody;

    @Value("classpath:json/assignment/quality-confirmation/not-ok.json")
    private Resource qualityNotOkBody;

    @MockitoBean
    private GetLinkAssignmentUseCase getUseCase;

    @MockitoBean
    private ConfirmWorkThroughLinkUseCase confirmWorkUseCase;

    @MockitoBean
    private ConfirmQualityThroughLinkUseCase confirmQualityUseCase;

    @Test
    void testGetLinkAssignment_givenLinkWithoutSession_shouldReturnAssignmentWithoutClientDataAndVisitCode(
            final SoftAssertions softly
    ) throws IOException {
        // given
        final var linked = finishedAssignment(AssignmentStatus.ASSIGNED);
        given(getUseCase.getForLink(TOKEN)).willReturn(linked);

        // when
        final var result = getAnonymous(GET_PATH, TOKEN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(json(result))
                .doesNotContain(linked.contractor().lastName())
                .doesNotContain(linked.contractor().phone())
                .doesNotContain("visitCode")
                .doesNotContain("client");
        final var body = body(result, LinkAssignmentRest.class);
        softly.assertThat(body.getContractor().getFirstName()).isEqualTo(linked.contractor().firstName());
        softly.assertThat(body.getFinishedAt()).isNotNull();
    }

    @Test
    void testGetLinkAssignment_givenUnknownToken_shouldReturnNotFound() {
        // given
        given(getUseCase.getForLink(TOKEN)).willThrow(new AccessLinkNotFoundException());

        // when
        final var result = getAnonymous(GET_PATH, TOKEN);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testConfirmWorkThroughLink_givenUsableLink_shouldReturnConfirmedAssignment() throws IOException {
        // given
        given(confirmWorkUseCase.confirmWorkThroughLink(TOKEN, true))
                .willReturn(assignment(AssignmentStatus.WORK_CONFIRMED));

        // when
        final var result = postJsonAnonymous(WORK_PATH, workDoneBody, TOKEN);

        // then
        assertThat(body(result, LinkAssignmentRest.class).getStatus()).isEqualTo(AssignmentStatusRest.WORK_CONFIRMED);
    }

    @Test
    void testConfirmWorkThroughLink_givenUsedLink_shouldReturnGone() throws IOException {
        // given
        given(confirmWorkUseCase.confirmWorkThroughLink(TOKEN, true)).willThrow(new AccessLinkExpiredException());

        // when
        final var result = postJsonAnonymous(WORK_PATH, workDoneBody, TOKEN);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.GONE);
    }

    @Test
    void testConfirmWorkThroughLink_givenAlreadyConfirmed_shouldReturnConflict() throws IOException {
        // given
        given(confirmWorkUseCase.confirmWorkThroughLink(TOKEN, true)).willThrow(
                new AssignmentStateConflictException(AssignmentStateConflictException.WORK_CONFIRMATION_NOT_ALLOWED));

        // when
        final var result = postJsonAnonymous(WORK_PATH, workDoneBody, TOKEN);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void testConfirmQualityThroughLink_givenNegativeAnswer_shouldPassDescription() throws IOException {
        // given
        given(confirmQualityUseCase.confirmQualityThroughLink(TOKEN, false, COMPLAINT_DESCRIPTION))
                .willReturn(assignment(AssignmentStatus.DISPUTED));

        // when
        final var result = postJsonAnonymous(QUALITY_PATH, qualityNotOkBody, TOKEN);

        // then
        assertThat(body(result, LinkAssignmentRest.class).getStatus()).isEqualTo(AssignmentStatusRest.DISPUTED);
    }
}
