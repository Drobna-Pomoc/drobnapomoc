package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.AssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApiController;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentListRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminCancelAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmQualityUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmWorkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmQualityOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmWorkOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.FinishMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListAllAssignmentsUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListMyAssignmentsUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.StartMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentNotFoundException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentStateConflictException;
import com.drobnapomoc.drobnapomoc.assignment.domain.exception.AssignmentValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.util.List;
import java.util.Objects;

import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.ASSIGNMENT_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.CANCEL_REASON;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.REQUEST_ID;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.VISIT_CODE;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.assignment;
import static com.drobnapomoc.drobnapomoc.assignment.AssignmentTestData.finishedAssignment;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@WebMvcTest({
        AssignmentsApiController.class,
        ContractorAssignmentsApiController.class,
        AdminAssignmentsApiController.class
})
@Import({
        AssignmentsApiDelegateImpl.class,
        ContractorAssignmentsApiDelegateImpl.class,
        AdminAssignmentsApiDelegateImpl.class,
        AssignmentWebMapperImpl.class,
        AssignmentExceptionHandler.class
})
class AssignmentControllerTest extends BaseControllerTest {

    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final String MY_REQUEST_ASSIGNMENT_PATH = BASE_PATH + AssignmentsApi.PATH_GET_MY_SERVICE_REQUEST_ASSIGNMENT;
    private static final String MY_REQUEST_WORK_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_WORK_ON_MY_SERVICE_REQUEST;
    private static final String MY_REQUEST_QUALITY_PATH = BASE_PATH + AssignmentsApi.PATH_CONFIRM_QUALITY_ON_MY_SERVICE_REQUEST;
    private static final String MY_REQUEST_CANCEL_PATH = BASE_PATH + AssignmentsApi.PATH_CANCEL_MY_SERVICE_REQUEST_ASSIGNMENT;
    private static final String MY_ASSIGNMENTS_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_LIST_MY_ASSIGNMENTS;
    private static final String MY_ASSIGNMENT_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_GET_MY_ASSIGNMENT;
    private static final String START_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_START_MY_ASSIGNMENT;
    private static final String FINISH_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_FINISH_MY_ASSIGNMENT;
    private static final String CONTRACTOR_CANCEL_PATH = BASE_PATH + ContractorAssignmentsApi.PATH_CANCEL_MY_ASSIGNMENT;
    private static final String ADMIN_LIST_PATH = BASE_PATH + AdminAssignmentsApi.PATH_LIST_ALL_ASSIGNMENTS;
    private static final String ADMIN_GET_PATH = BASE_PATH + AdminAssignmentsApi.PATH_GET_ASSIGNMENT;
    private static final String ADMIN_WORK_PATH = BASE_PATH + AdminAssignmentsApi.PATH_ADMIN_CONFIRM_WORK;
    private static final String ADMIN_QUALITY_PATH = BASE_PATH + AdminAssignmentsApi.PATH_ADMIN_CONFIRM_QUALITY;
    private static final String ADMIN_CANCEL_PATH = BASE_PATH + AdminAssignmentsApi.PATH_ADMIN_CANCEL_ASSIGNMENT;

    @Value("classpath:json/assignment/work-confirmation/done.json")
    private Resource workDoneBody;

    @Value("classpath:json/assignment/work-confirmation/not-done.json")
    private Resource workNotDoneBody;

    @Value("classpath:json/assignment/quality-confirmation/ok.json")
    private Resource qualityOkBody;

    @Value("classpath:json/assignment/quality-confirmation/not-ok.json")
    private Resource qualityNotOkBody;

    @Value("classpath:json/assignment/cancel-assignment/valid.json")
    private Resource cancelBody;

    @Value("classpath:json/assignment/cancel-assignment/missing-reason.json")
    private Resource missingReasonBody;

    @MockitoBean
    private GetMyServiceRequestAssignmentUseCase getForMyRequestUseCase;

    @MockitoBean
    private ConfirmWorkOnMyServiceRequestUseCase confirmWorkOnMyRequestUseCase;

    @MockitoBean
    private ConfirmQualityOnMyServiceRequestUseCase confirmQualityOnMyRequestUseCase;

    @MockitoBean
    private CancelMyServiceRequestAssignmentUseCase cancelForMyRequestUseCase;

    @MockitoBean
    private ListMyAssignmentsUseCase listMyUseCase;

    @MockitoBean
    private FinishMyAssignmentUseCase finishUseCase;

    @MockitoBean
    private GetMyAssignmentUseCase getMyUseCase;

    @MockitoBean
    private StartMyAssignmentUseCase startUseCase;

    @MockitoBean
    private CancelMyAssignmentUseCase cancelMyUseCase;

    @MockitoBean
    private ListAllAssignmentsUseCase listAllUseCase;

    @MockitoBean
    private GetAssignmentUseCase getUseCase;

    @MockitoBean
    private AdminConfirmWorkUseCase adminConfirmWorkUseCase;

    @MockitoBean
    private AdminConfirmQualityUseCase adminConfirmQualityUseCase;

    @MockitoBean
    private AdminCancelAssignmentUseCase adminCancelUseCase;

    @Test
    void testGetMyServiceRequestAssignment_givenClient_shouldReturnAssignmentWithClientAndCode(final SoftAssertions softly) throws IOException {
        // given
        given(getForMyRequestUseCase.getForMyServiceRequest(USER_ID, REQUEST_ID)).willReturn(assignment(AssignmentStatus.ASSIGNED));

        // when
        final var result = getAs(MY_REQUEST_ASSIGNMENT_PATH, AccountRole.CLIENT, REQUEST_ID);

        // then
        final var response = body(result, AssignmentRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(response.getId()).isEqualTo(ASSIGNMENT_ID);
        softly.assertThat(response.getStatus()).isEqualTo(AssignmentStatusRest.ASSIGNED);
        softly.assertThat(response.getVisitCode()).isEqualTo(VISIT_CODE);
        softly.assertThat(response.getClient()).isNotNull();
        softly.assertThat(json(result)).doesNotContain(":null", "\"startedAt\"", "\"workDone\"", "\"cancelReason\"");
    }

    @Test
    void testGetMyServiceRequestAssignment_givenAnonymous_shouldReturnUnauthorized() {
        // when
        final var result = mockMvc.get().uri(MY_REQUEST_ASSIGNMENT_PATH, REQUEST_ID).exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void testGetMyServiceRequestAssignment_givenNoActiveAssignment_shouldReturnNotFound(final SoftAssertions softly) throws IOException {
        // given
        given(getForMyRequestUseCase.getForMyServiceRequest(USER_ID, REQUEST_ID))
                .willThrow(AssignmentNotFoundException.serviceRequest(REQUEST_ID));

        // when
        final var result = getAs(MY_REQUEST_ASSIGNMENT_PATH, AccountRole.CLIENT, REQUEST_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(result).getCode()).isEqualTo("NOT_FOUND");
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenWorkDone_shouldPassAnswerToUseCase() throws IOException {
        // given
        given(confirmWorkOnMyRequestUseCase.confirmWorkOnMyServiceRequest(USER_ID, REQUEST_ID, true))
                .willReturn(assignment(AssignmentStatus.WORK_CONFIRMED));

        // when
        final var result = postJson(MY_REQUEST_WORK_PATH, AccountRole.CLIENT, workDoneBody, REQUEST_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getStatus()).isEqualTo(AssignmentStatusRest.WORK_CONFIRMED);
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenStateConflict_shouldReturnConflictWithMessage(final SoftAssertions softly) throws IOException {
        // given
        given(confirmWorkOnMyRequestUseCase.confirmWorkOnMyServiceRequest(USER_ID, REQUEST_ID, false))
                .willThrow(new AssignmentStateConflictException(AssignmentStateConflictException.WORK_CONFIRMATION_NOT_ALLOWED));

        // when
        final var result = postJson(MY_REQUEST_WORK_PATH, AccountRole.CLIENT, workNotDoneBody, REQUEST_ID);

        // then
        final var error = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error.getCode()).isEqualTo("ASSIGNMENT_STATE_CONFLICT");
        softly.assertThat(error.getMessage()).isEqualTo(AssignmentStateConflictException.WORK_CONFIRMATION_NOT_ALLOWED);
    }

    @Test
    void testConfirmWorkOnMyServiceRequest_givenNoCsrf_shouldReturnForbidden() throws IOException {
        // when
        final var result = mockMvc.post()
                .uri(MY_REQUEST_WORK_PATH, REQUEST_ID)
                .with(loggedInAs(AccountRole.CLIENT))
                .contentType(MediaType.APPLICATION_JSON)
                .content(workDoneBody.getContentAsByteArray())
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenQualityOk_shouldReturnCompletedAssignment() throws IOException {
        // given
        given(confirmQualityOnMyRequestUseCase.confirmQualityOnMyServiceRequest(USER_ID, REQUEST_ID, true, null))
                .willReturn(assignment(AssignmentStatus.COMPLETED));

        // when
        final var result = postJson(MY_REQUEST_QUALITY_PATH, AccountRole.CLIENT, qualityOkBody, REQUEST_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getStatus()).isEqualTo(AssignmentStatusRest.COMPLETED);
    }

    @Test
    void testConfirmQualityOnMyServiceRequest_givenQualityNotOkWithDescription_shouldPassDescriptionToUseCase() throws IOException {
        // given
        given(confirmQualityOnMyRequestUseCase.confirmQualityOnMyServiceRequest(USER_ID, 
                REQUEST_ID, false, "Kran nadal kapie po wymianie uszczelki, pod zlewem zbiera się woda."))
                .willReturn(assignment(AssignmentStatus.DISPUTED));

        // when
        final var result = postJson(MY_REQUEST_QUALITY_PATH, AccountRole.CLIENT, qualityNotOkBody, REQUEST_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getStatus()).isEqualTo(AssignmentStatusRest.DISPUTED);
    }

    @Test
    void testCancelMyServiceRequestAssignment_givenReason_shouldReturnCancelledAssignment(final SoftAssertions softly) throws IOException {
        // given
        given(cancelForMyRequestUseCase.cancelForMyServiceRequest(USER_ID, REQUEST_ID, CANCEL_REASON))
                .willReturn(assignment(AssignmentStatus.CANCELLED));

        // when
        final var result = postJson(MY_REQUEST_CANCEL_PATH, AccountRole.CLIENT, cancelBody, REQUEST_ID);

        // then
        final var response = body(result, AssignmentRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(response.getStatus()).isEqualTo(AssignmentStatusRest.CANCELLED);
        softly.assertThat(response.getCancelReason()).isEqualTo(CANCEL_REASON);
    }

    @Test
    void testCancelMyServiceRequestAssignment_givenMissingReason_shouldReturnUnprocessableContent() throws IOException {
        // when
        final var result = postJson(MY_REQUEST_CANCEL_PATH, AccountRole.CLIENT, missingReasonBody, REQUEST_ID);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        then(cancelForMyRequestUseCase).shouldHaveNoInteractions();
    }

    @Test
    void testCancelMyServiceRequestAssignment_givenDomainValidationException_shouldReturnFieldErrors(final SoftAssertions softly) throws IOException {
        // given
        given(cancelForMyRequestUseCase.cancelForMyServiceRequest(USER_ID, REQUEST_ID, CANCEL_REASON))
                .willThrow(new AssignmentValidationException(List.of(
                        new FieldViolation("reason", "Powód anulowania nie może być pusty."))));

        // when
        final var result = postJson(MY_REQUEST_CANCEL_PATH, AccountRole.CLIENT, cancelBody, REQUEST_ID);

        // then
        final var error = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error.getErrors()).extracting(FieldErrorRest::getField).containsExactly("reason");
    }

    @Test
    void testListMyAssignments_givenContractor_shouldOmitClientOfCancelledAssignment(final SoftAssertions softly) throws IOException {
        // given
        given(listMyUseCase.listMine(USER_ID, FIRST_PAGE)).willReturn(Page.of(List.of(
                assignment(AssignmentStatus.ASSIGNED), assignment(AssignmentStatus.CANCELLED).forContractor()), FIRST_PAGE, 2));

        // when
        final var result = getAs(MY_ASSIGNMENTS_PATH, AccountRole.CONTRACTOR);

        // then
        final var response = body(result, AssignmentListRest.class).getData();
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(response).hasSize(2);
        softly.assertThat(response.get(0).getClient()).isNotNull();
        softly.assertThat(response.get(1).getClient()).isNull();
        softly.assertThat(response.get(1).getVisitCode()).isNull();
    }

    @Test
    void testListMyAssignments_givenClientRole_shouldReturnForbidden() {
        // when
        final var result = getAs(MY_ASSIGNMENTS_PATH, AccountRole.CLIENT);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testGetMyAssignment_givenNonNumericId_shouldReturnBadRequest() {
        // when
        final var result = getAs(MY_ASSIGNMENT_PATH, AccountRole.CONTRACTOR, "abc");

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void testGetMyAssignment_givenOwnAssignment_shouldReturnIt() throws IOException {
        // given
        given(getMyUseCase.getMine(USER_ID, ASSIGNMENT_ID)).willReturn(assignment(AssignmentStatus.IN_PROGRESS));

        // when
        final var result = getAs(MY_ASSIGNMENT_PATH, AccountRole.CONTRACTOR, ASSIGNMENT_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getStartedAt()).isNotNull();
    }

    @Test
    void testFinishMyAssignment_givenContractor_shouldReturnFinishedAssignment() throws IOException {
        // given
        given(finishUseCase.finish(USER_ID, ASSIGNMENT_ID)).willReturn(finishedAssignment(AssignmentStatus.ASSIGNED));

        // when
        final var result = postAction(FINISH_PATH, AccountRole.CONTRACTOR, ASSIGNMENT_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getFinishedAt()).isNotNull();
    }

    @Test
    void testFinishMyAssignment_givenFinishNotAllowed_shouldReturnConflict(final SoftAssertions softly)
            throws IOException {
        // given
        given(finishUseCase.finish(USER_ID, ASSIGNMENT_ID)).willThrow(
                new AssignmentStateConflictException(AssignmentStateConflictException.FINISH_NOT_ALLOWED));

        // when
        final var result = postAction(FINISH_PATH, AccountRole.CONTRACTOR, ASSIGNMENT_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error(result).getCode()).isEqualTo("ASSIGNMENT_STATE_CONFLICT");
    }

    @Test
    void testStartMyAssignment_givenContractor_shouldReturnStartedAssignment() throws IOException {
        // given
        given(startUseCase.start(USER_ID, ASSIGNMENT_ID)).willReturn(assignment(AssignmentStatus.IN_PROGRESS));

        // when
        final var result = postAction(START_PATH, AccountRole.CONTRACTOR, ASSIGNMENT_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getStatus()).isEqualTo(AssignmentStatusRest.IN_PROGRESS);
    }

    @Test
    void testCancelMyAssignment_givenContractor_shouldReturnViewWithoutClientData(final SoftAssertions softly) throws IOException {
        // given
        given(cancelMyUseCase.cancelMine(USER_ID, ASSIGNMENT_ID, CANCEL_REASON))
                .willReturn(assignment(AssignmentStatus.CANCELLED).forContractor());

        // when
        final var result = postJson(CONTRACTOR_CANCEL_PATH, AccountRole.CONTRACTOR, cancelBody, ASSIGNMENT_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(json(result)).doesNotContain("\"client\"", "\"visitCode\"");
    }

    @Test
    void testListAllAssignments_givenStatusFilter_shouldPassItToUseCase() throws IOException {
        // given
        given(listAllUseCase.listAll(AssignmentStatus.UNDER_REVIEW, FIRST_PAGE)).willReturn(Page.of(List.of(assignment(AssignmentStatus.UNDER_REVIEW)), FIRST_PAGE, 1));

        // when
        final var result = getAs(ADMIN_LIST_PATH + "?status=UNDER_REVIEW", AccountRole.CONSULTANT);

        // then
        assertThat(body(result, AssignmentListRest.class).getData()).extracting(AssignmentRest::getStatus)
                .containsExactly(AssignmentStatusRest.UNDER_REVIEW);
    }

    @Test
    void testListAllAssignments_givenUnknownStatus_shouldReturnBadRequest(final SoftAssertions softly) throws IOException {
        // when
        final var result = getAs(ADMIN_LIST_PATH + "?status=FOO", AccountRole.ADMIN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getCode()).isEqualTo("MALFORMED_REQUEST");
    }

    @Test
    void testListAllAssignments_givenContractorRole_shouldReturnForbidden() {
        // when
        final var result = getAs(ADMIN_LIST_PATH, AccountRole.CONTRACTOR);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testGetAssignment_givenConsultant_shouldReturnAssignment() throws IOException {
        // given
        given(getUseCase.get(ASSIGNMENT_ID)).willReturn(assignment(AssignmentStatus.DISPUTED));

        // when
        final var result = getAs(ADMIN_GET_PATH, AccountRole.CONSULTANT, ASSIGNMENT_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getQualityOk()).isFalse();
    }

    @Test
    void testAdminConfirmWork_givenConsultant_shouldPassAnswerToUseCase() throws IOException {
        // given
        given(adminConfirmWorkUseCase.adminConfirmWork(ASSIGNMENT_ID, true)).willReturn(assignment(AssignmentStatus.WORK_CONFIRMED));

        // when
        final var result = postJson(ADMIN_WORK_PATH, AccountRole.CONSULTANT, workDoneBody, ASSIGNMENT_ID);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testAdminConfirmQuality_givenConsultant_shouldPassAnswerToUseCase() throws IOException {
        // given
        given(adminConfirmQualityUseCase.adminConfirmQuality(USER_ID, ASSIGNMENT_ID, true, null))
                .willReturn(assignment(AssignmentStatus.COMPLETED));

        // when
        final var result = postJson(ADMIN_QUALITY_PATH, AccountRole.ADMIN, qualityOkBody, ASSIGNMENT_ID);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testAdminCancelAssignment_givenConsultant_shouldReturnCancelledAssignment() throws IOException {
        // given
        given(adminCancelUseCase.adminCancel(USER_ID, ASSIGNMENT_ID, CANCEL_REASON)).willReturn(assignment(AssignmentStatus.CANCELLED));

        // when
        final var result = postJson(ADMIN_CANCEL_PATH, AccountRole.CONSULTANT, cancelBody, ASSIGNMENT_ID);

        // then
        assertThat(body(result, AssignmentRest.class).getCancelledAt()).isNotNull();
    }

    @Test
    void testListAllAssignments_givenPageAndSize_shouldPassThemAndReturnPageInfo(final SoftAssertions softly) throws IOException {
        // given
        final var request = new PageRequest(1, 2);
        given(listAllUseCase.listAll(null, request))
                .willReturn(Page.of(List.of(assignment(AssignmentStatus.ASSIGNED)), request, 3));

        // when
        final var page = Objects.requireNonNull(
                body(getAs(ADMIN_LIST_PATH + "?page=1&size=2", AccountRole.CONSULTANT), AssignmentListRest.class).getPage());

        // then
        softly.assertThat(page.getNumber()).isEqualTo(1);
        softly.assertThat(page.getSize()).isEqualTo(2);
        softly.assertThat(page.getTotalElements()).isEqualTo(3);
        softly.assertThat(page.getTotalPages()).isEqualTo(2);
    }

    @Test
    void testListAllAssignments_givenSizeAboveMaximum_shouldReturnBadRequest(final SoftAssertions softly) throws IOException {
        // when
        final var result = getAs(ADMIN_LIST_PATH + "?size=101", AccountRole.CONSULTANT);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getMessage()).isEqualTo("Niepoprawny parametr size.");
    }

    @Test
    void testListAllAssignments_givenNegativePage_shouldReturnBadRequest(final SoftAssertions softly) throws IOException {
        // when
        final var result = getAs(ADMIN_LIST_PATH + "?page=-1", AccountRole.CONSULTANT);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getMessage()).isEqualTo("Niepoprawny parametr page.");
    }
}
