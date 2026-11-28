package com.drobnapomoc.drobnapomoc.complaint.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.AdminComplaintsApi;
import com.drobnapomoc.drobnapomoc.api.AdminComplaintsApiController;
import com.drobnapomoc.drobnapomoc.api.ComplaintsApi;
import com.drobnapomoc.drobnapomoc.api.ComplaintsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorComplaintsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorComplaintsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintDecisionRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.complaint.application.command.CloseComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.CloseComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetMyAssignmentComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetMyServiceRequestComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.ListAllComplaintsUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.StartComplaintReviewUseCase;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintNotFoundException;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintStateConflictException;
import com.drobnapomoc.drobnapomoc.complaint.domain.exception.ComplaintValidationException;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import java.io.IOException;
import java.util.List;

import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.ASSIGNMENT_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.COMPLAINT_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.DECISION_NOTE;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.DESCRIPTION;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.REQUEST_ID;
import static com.drobnapomoc.drobnapomoc.complaint.ComplaintTestData.complaint;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@WebMvcTest({
        ComplaintsApiController.class,
        ContractorComplaintsApiController.class,
        AdminComplaintsApiController.class
})
@Import({
        ComplaintsApiDelegateImpl.class,
        ContractorComplaintsApiDelegateImpl.class,
        AdminComplaintsApiDelegateImpl.class,
        ComplaintWebMapperImpl.class,
        ComplaintExceptionHandler.class
})
class ComplaintControllerTest extends BaseControllerTest {

    private static final String MY_REQUEST_COMPLAINT_PATH = BASE_PATH + ComplaintsApi.PATH_GET_MY_SERVICE_REQUEST_COMPLAINT;
    private static final String MY_ASSIGNMENT_COMPLAINT_PATH =
            BASE_PATH + ContractorComplaintsApi.PATH_GET_MY_ASSIGNMENT_COMPLAINT;
    private static final String ADMIN_LIST_PATH = BASE_PATH + AdminComplaintsApi.PATH_LIST_ALL_COMPLAINTS;
    private static final String ADMIN_GET_PATH = BASE_PATH + AdminComplaintsApi.PATH_GET_COMPLAINT;
    private static final String ADMIN_START_REVIEW_PATH = BASE_PATH + AdminComplaintsApi.PATH_START_COMPLAINT_REVIEW;
    private static final String ADMIN_CLOSE_PATH = BASE_PATH + AdminComplaintsApi.PATH_CLOSE_COMPLAINT;

    @Value("classpath:json/complaint/close/upheld.json")
    private Resource closeUpheldBody;

    @Value("classpath:json/complaint/close/blank-note.json")
    private Resource closeBlankNoteBody;

    @Value("classpath:json/complaint/close/missing-decision.json")
    private Resource closeMissingDecisionBody;

    @MockitoBean
    private GetMyServiceRequestComplaintUseCase getForMyServiceRequestUseCase;

    @MockitoBean
    private GetMyAssignmentComplaintUseCase getForMyAssignmentUseCase;

    @MockitoBean
    private ListAllComplaintsUseCase listAllUseCase;

    @MockitoBean
    private GetComplaintUseCase getUseCase;

    @MockitoBean
    private StartComplaintReviewUseCase startReviewUseCase;

    @MockitoBean
    private CloseComplaintUseCase closeUseCase;

    @Test
    void testGetMyServiceRequestComplaint_givenClient_shouldReturnOpenComplaintOmittingNulls(final SoftAssertions softly) throws IOException {
        // given
        given(getForMyServiceRequestUseCase.getForMyServiceRequest(REQUEST_ID)).willReturn(complaint(ComplaintStatus.OPEN));

        // when
        final var result = mockMvc.get().uri(MY_REQUEST_COMPLAINT_PATH, REQUEST_ID).with(loggedInAs("CLIENT")).exchange();

        // then
        final var response = body(result, ComplaintRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(response.getId()).isEqualTo(COMPLAINT_ID);
        softly.assertThat(response.getStatus()).isEqualTo(ComplaintStatusRest.OPEN);
        softly.assertThat(response.getDescription()).isEqualTo(DESCRIPTION);
        softly.assertThat(json(result)).doesNotContain(":null", "\"handledBy\"", "\"decision\"", "\"decisionNote\"", "\"closedAt\"");
    }

    @Test
    void testGetMyServiceRequestComplaint_givenAnonymous_shouldReturnUnauthorized() {
        // when
        final var result = mockMvc.get().uri(MY_REQUEST_COMPLAINT_PATH, REQUEST_ID).exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void testGetMyServiceRequestComplaint_givenMissingComplaint_shouldReturnNotFound(final SoftAssertions softly) throws IOException {
        // given
        given(getForMyServiceRequestUseCase.getForMyServiceRequest(REQUEST_ID))
                .willThrow(ComplaintNotFoundException.serviceRequest(REQUEST_ID));

        // when
        final var result = mockMvc.get().uri(MY_REQUEST_COMPLAINT_PATH, REQUEST_ID).with(loggedInAs("CLIENT")).exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(result).getCode()).isEqualTo("NOT_FOUND");
    }

    @Test
    void testGetMyAssignmentComplaint_givenContractor_shouldReturnComplaint() throws IOException {
        // given
        given(getForMyAssignmentUseCase.getForMyAssignment(ASSIGNMENT_ID)).willReturn(complaint(ComplaintStatus.IN_REVIEW));

        // when
        final var result = mockMvc.get()
                .uri(MY_ASSIGNMENT_COMPLAINT_PATH, ASSIGNMENT_ID)
                .with(loggedInAs("CONTRACTOR"))
                .exchange();

        // then
        assertThat(body(result, ComplaintRest.class).getStatus()).isEqualTo(ComplaintStatusRest.IN_REVIEW);
    }

    @Test
    void testGetMyAssignmentComplaint_givenClientRole_shouldReturnForbidden() {
        // when
        final var result = mockMvc.get()
                .uri(MY_ASSIGNMENT_COMPLAINT_PATH, ASSIGNMENT_ID)
                .with(loggedInAs("CLIENT"))
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testGetMyAssignmentComplaint_givenNonNumericId_shouldReturnNotFound() {
        // when
        final var result = mockMvc.get()
                .uri(MY_ASSIGNMENT_COMPLAINT_PATH, "abc")
                .with(loggedInAs("CONTRACTOR"))
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void testListAllComplaints_givenStatusFilter_shouldPassItToUseCase() throws IOException {
        // given
        given(listAllUseCase.listAll(ComplaintStatus.OPEN)).willReturn(List.of(complaint(ComplaintStatus.OPEN)));

        // when
        final var result = mockMvc.get()
                .uri(ADMIN_LIST_PATH + "?status=OPEN")
                .with(loggedInAs("CONSULTANT"))
                .exchange();

        // then
        assertThat(body(result, ComplaintRest[].class))
                .extracting(ComplaintRest::getStatus)
                .containsExactly(ComplaintStatusRest.OPEN);
    }

    @Test
    void testListAllComplaints_givenUnknownStatus_shouldReturnBadRequest(final SoftAssertions softly) throws IOException {
        // when
        final var result = mockMvc.get()
                .uri(ADMIN_LIST_PATH + "?status=UNKNOWN")
                .with(loggedInAs("ADMIN"))
                .exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getCode()).isEqualTo("MALFORMED_REQUEST");
    }

    @Test
    void testListAllComplaints_givenContractorRole_shouldReturnForbidden() {
        // when
        final var result = mockMvc.get().uri(ADMIN_LIST_PATH).with(loggedInAs("CONTRACTOR")).exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testGetComplaint_givenAdmin_shouldReturnComplaint() throws IOException {
        // given
        given(getUseCase.get(COMPLAINT_ID)).willReturn(complaint(ComplaintStatus.CLOSED));

        // when
        final var result = mockMvc.get().uri(ADMIN_GET_PATH, COMPLAINT_ID).with(loggedInAs("ADMIN")).exchange();

        // then
        assertThat(body(result, ComplaintRest.class).getDecision()).isEqualTo(ComplaintDecisionRest.UPHELD);
    }

    @Test
    void testStartComplaintReview_givenConsultant_shouldReturnInReviewComplaint() throws IOException {
        // given
        given(startReviewUseCase.startReview(COMPLAINT_ID)).willReturn(complaint(ComplaintStatus.IN_REVIEW));

        // when
        final var result = mockMvc.post()
                .uri(ADMIN_START_REVIEW_PATH, COMPLAINT_ID)
                .with(loggedInAs("CONSULTANT"))
                .with(csrf())
                .exchange();

        // then
        assertThat(body(result, ComplaintRest.class).getStatus()).isEqualTo(ComplaintStatusRest.IN_REVIEW);
    }

    @Test
    void testStartComplaintReview_givenNoCsrf_shouldReturnForbidden() {
        // when
        final var result = mockMvc.post()
                .uri(ADMIN_START_REVIEW_PATH, COMPLAINT_ID)
                .with(loggedInAs("CONSULTANT"))
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testStartComplaintReview_givenStateConflict_shouldReturnConflictWithMessage(final SoftAssertions softly) throws IOException {
        // given
        given(startReviewUseCase.startReview(COMPLAINT_ID))
                .willThrow(new ComplaintStateConflictException(ComplaintStateConflictException.START_REVIEW_NOT_ALLOWED));

        // when
        final var result = mockMvc.post()
                .uri(ADMIN_START_REVIEW_PATH, COMPLAINT_ID)
                .with(loggedInAs("CONSULTANT"))
                .with(csrf())
                .exchange();

        // then
        final var error = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error.getCode()).isEqualTo("COMPLAINT_STATE_CONFLICT");
        softly.assertThat(error.getMessage()).isEqualTo(ComplaintStateConflictException.START_REVIEW_NOT_ALLOWED);
    }

    @Test
    void testCloseComplaint_givenValidInput_shouldReturnClosedComplaint(final SoftAssertions softly) throws IOException {
        // given
        given(closeUseCase.close(new CloseComplaintCommand(COMPLAINT_ID, ComplaintDecision.UPHELD, DECISION_NOTE)))
                .willReturn(complaint(ComplaintStatus.CLOSED));

        // when
        final var result = postJson(ADMIN_CLOSE_PATH, COMPLAINT_ID, "ADMIN", closeUpheldBody);

        // then
        final var response = body(result, ComplaintRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(response.getStatus()).isEqualTo(ComplaintStatusRest.CLOSED);
        softly.assertThat(response.getDecision()).isEqualTo(ComplaintDecisionRest.UPHELD);
        softly.assertThat(response.getDecisionNote()).isEqualTo(DECISION_NOTE);
    }

    @Test
    void testCloseComplaint_givenMissingDecision_shouldReturnUnprocessableContent() throws IOException {
        // when
        final var result = postJson(ADMIN_CLOSE_PATH, COMPLAINT_ID, "ADMIN", closeMissingDecisionBody);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        then(closeUseCase).shouldHaveNoInteractions();
    }

    @Test
    void testCloseComplaint_givenDomainValidationException_shouldReturnFieldErrors(final SoftAssertions softly) throws IOException {
        // given
        given(closeUseCase.close(new CloseComplaintCommand(COMPLAINT_ID, ComplaintDecision.UPHELD, "   ")))
                .willThrow(new ComplaintValidationException(List.of(
                        new FieldViolation("decisionNote", "Uzasadnienie decyzji nie może być puste."))));

        // when
        final var result = postJson(ADMIN_CLOSE_PATH, COMPLAINT_ID, "CONSULTANT", closeBlankNoteBody);

        // then
        final var error = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error.getErrors()).extracting(FieldErrorRest::getField).containsExactly("decisionNote");
    }

    private MvcTestResult postJson(final String path, final long id, final String role, final Resource body) throws IOException {
        return mockMvc.post()
                .uri(path, id)
                .with(loggedInAs(role))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body.getContentAsByteArray())
                .exchange();
    }
}
