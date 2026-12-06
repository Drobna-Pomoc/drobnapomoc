package com.drobnapomoc.drobnapomoc.servicerequest.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.AdminServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.AdminServiceRequestsApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.ContractorServiceRequestsApiController;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApi;
import com.drobnapomoc.drobnapomoc.api.ServiceRequestsApiController;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.api.model.PageInfoRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListingListRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestListingRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestRest;
import com.drobnapomoc.drobnapomoc.servicerequest.application.command.ClientCommand;
import com.drobnapomoc.drobnapomoc.servicerequest.application.command.CreateServiceRequestCommand;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CancelMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CancelServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.CreateServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetOpenServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.GetServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListAllServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListMyServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.application.port.in.ListOpenServiceRequestsUseCase;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.RequestChannel;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotCancellableException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestNotFoundException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.exception.ServiceRequestValidationException;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AdminServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.AvailabilityRange;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.ClientSearch;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.MyServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.OpenServiceRequestFilter;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.filter.PlaceFilter;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.UnauthenticatedException;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@WebMvcTest({
        ServiceRequestsApiController.class,
        ContractorServiceRequestsApiController.class,
        AdminServiceRequestsApiController.class
})
@Import({
        ServiceRequestsApiDelegateImpl.class,
        ContractorServiceRequestsApiDelegateImpl.class,
        AdminServiceRequestsApiDelegateImpl.class,
        ServiceRequestWebMapperImpl.class,
        ServiceRequestExceptionHandler.class
})
class ServiceRequestControllerTest extends BaseControllerTest {

    private static final PlaceFilter NO_PLACE = new PlaceFilter(Set.of(), Set.of());
    private static final AvailabilityRange ANY_TIME = new AvailabilityRange(null, null);
    private static final PageRequest FIRST_PAGE = new PageRequest(0, PageRequest.DEFAULT_SIZE);
    private static final MyServiceRequestFilter NO_MY_FILTER = new MyServiceRequestFilter(Set.of());
    private static final OpenServiceRequestFilter NO_OPEN_FILTER =
            new OpenServiceRequestFilter(Set.of(), NO_PLACE, ANY_TIME);
    private static final AdminServiceRequestFilter NO_ADMIN_FILTER =
            new AdminServiceRequestFilter(Set.of(), Set.of(), NO_PLACE, ANY_TIME, null, null);
    private static final String CREATE_PATH = BASE_PATH + ServiceRequestsApi.PATH_CREATE_SERVICE_REQUEST;
    private static final String MINE_PATH = BASE_PATH + ServiceRequestsApi.PATH_LIST_MY_SERVICE_REQUESTS;
    private static final String MINE_BY_ID_PATH = BASE_PATH + ServiceRequestsApi.PATH_GET_MY_SERVICE_REQUEST;
    private static final String OPEN_PATH = BASE_PATH + ContractorServiceRequestsApi.PATH_LIST_OPEN_SERVICE_REQUESTS;
    private static final String OPEN_BY_ID_PATH = BASE_PATH + ContractorServiceRequestsApi.PATH_GET_OPEN_SERVICE_REQUEST;
    private static final String ADMIN_PATH = BASE_PATH + AdminServiceRequestsApi.PATH_LIST_ALL_SERVICE_REQUESTS;
    private static final String ADMIN_BY_ID_PATH = BASE_PATH + AdminServiceRequestsApi.PATH_GET_SERVICE_REQUEST;
    private static final String CANCEL_MINE_PATH = BASE_PATH + ServiceRequestsApi.PATH_CANCEL_MY_SERVICE_REQUEST;
    private static final String ADMIN_CANCEL_PATH = BASE_PATH + AdminServiceRequestsApi.PATH_ADMIN_CANCEL_SERVICE_REQUEST;
    private static final String CANCEL_REASON = "Usterkę naprawił sąsiad.";

    private static final long REQUEST_ID = 1024L;
    private static final Instant CREATED_AT = Instant.parse("2026-11-23T11:00:00Z");
    private static final Instant EXPIRES_AT = Instant.parse("2026-12-07T11:00:00Z");
    private static final String DESCRIPTION = "Cieknie kran w kuchni, trzeba wymienić uszczelkę.";

    @Value("classpath:json/servicerequest/create-service-request/valid.json")
    private Resource validBody;

    @Value("classpath:json/servicerequest/create-service-request/with-optional-fields.json")
    private Resource withOptionalFieldsBody;

    @Value("classpath:json/servicerequest/create-service-request/non-polish-phone.json")
    private Resource nonPolishPhoneBody;

    @Value("classpath:json/servicerequest/cancel-service-request/valid.json")
    private Resource cancelBody;

    @Value("classpath:json/servicerequest/cancel-service-request/missing-reason.json")
    private Resource missingReasonBody;

    @MockitoBean
    private CreateServiceRequestUseCase createUseCase;

    @MockitoBean
    private ListMyServiceRequestsUseCase listMyUseCase;

    @MockitoBean
    private GetMyServiceRequestUseCase getMyUseCase;

    @MockitoBean
    private ListOpenServiceRequestsUseCase listOpenUseCase;

    @MockitoBean
    private GetOpenServiceRequestUseCase getOpenUseCase;

    @MockitoBean
    private ListAllServiceRequestsUseCase listAllUseCase;

    @MockitoBean
    private GetServiceRequestUseCase getUseCase;

    @MockitoBean
    private CancelMyServiceRequestUseCase cancelMineUseCase;

    @MockitoBean
    private CancelServiceRequestUseCase cancelUseCase;

    @Test
    void testCreateServiceRequest_givenAnonymousWithCsrf_shouldReturnCreatedWithoutEmptyFields(final SoftAssertions softly) throws IOException {
        // given
        given(createUseCase.create(any(), any())).willReturn(anonymousRequest());

        // when
        final var result = mockMvc.post().uri(CREATE_PATH).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(validBody.getContentAsByteArray()).exchange();

        // then
        final var responseJson = json(result);
        final var body = body(result, ServiceRequestRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CREATED);
        softly.assertThat(responseJson).doesNotContain("\"createdBy\"", "\"preferredFrom\"", "\"estimateMinMinor\"", "\"apartmentNumber\"");
        softly.assertThat(body.getId()).isEqualTo(REQUEST_ID);
        softly.assertThat(body.getClient().getPhone()).isEqualTo("+48600123456");
        softly.assertThat(body.getCreatedAt().toInstant()).isEqualTo(CREATED_AT);
    }

    @Test
    void testCreateServiceRequest_givenAllFields_shouldPassMappedCommandToUseCase() throws IOException {
        // given
        given(createUseCase.create(any(), any())).willReturn(anonymousRequest());

        // when
        mockMvc.post().uri(CREATE_PATH).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(withOptionalFieldsBody.getContentAsByteArray()).exchange();

        // then
        final var captor = ArgumentCaptor.forClass(CreateServiceRequestCommand.class);
        then(createUseCase).should().create(any(), captor.capture());
        assertThat(captor.getValue()).isEqualTo(new CreateServiceRequestCommand(
                null,
                new ClientCommand("Janina", "Nowak", "600123456", "ul. Lipowa", "12A", "5", "20-001", 1L),
                1L,
                DESCRIPTION,
                OffsetDateTime.of(2026, 12, 1, 9, 0, 0, 0, ZoneOffset.ofHours(1)).toInstant(),
                OffsetDateTime.of(2026, 12, 1, 15, 0, 0, 0, ZoneOffset.ofHours(1)).toInstant(),
                NotifyTarget.CAREGIVER,
                true
        ));
    }

    @Test
    void testCreateServiceRequest_givenNoCsrfToken_shouldReturnForbidden(final SoftAssertions softly) throws IOException {
        // when
        final var result = mockMvc.post().uri(CREATE_PATH)
                .contentType(MediaType.APPLICATION_JSON).content(validBody.getContentAsByteArray()).exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
        softly.assertThat(error(result).getCode()).isEqualTo("CSRF_INVALID");
    }

    @Test
    void testCreateServiceRequest_givenBusinessViolations_shouldReturnUnprocessableContent(final SoftAssertions softly) throws IOException {
        // given
        given(createUseCase.create(any(), any())).willThrow(new ServiceRequestValidationException(List.of(
                new FieldViolation("client.districtId", "Wybrana dzielnica nie istnieje."))));

        // when
        final var result = mockMvc.post().uri(CREATE_PATH).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(validBody.getContentAsByteArray()).exchange();

        // then
        final var error = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(error.getMessage()).isEqualTo("Dane nie przeszły walidacji.");
        softly.assertThat(error.getErrors()).containsExactly(
                new FieldErrorRest("client.districtId", "Wybrana dzielnica nie istnieje."));
    }

    @Test
    void testCreateServiceRequest_givenNonPolishPhone_shouldReturnUnprocessableContent(final SoftAssertions softly) throws IOException {
        // when
        final var result = mockMvc.post().uri(CREATE_PATH).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(nonPolishPhoneBody.getContentAsByteArray()).exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error(result).getErrors()).extracting(FieldErrorRest::getField).containsOnly("client.phone");
    }

    @Test
    void testListMyServiceRequests_givenNoSession_shouldReturnUnauthorized() {
        assertThat(mockMvc.get().uri(MINE_PATH).exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void testListMyServiceRequests_givenLoggedInClient_shouldReturnTheirRequests(final SoftAssertions softly) throws IOException {
        // given
        given(listMyUseCase.listMine(USER_ID, NO_MY_FILTER, FIRST_PAGE)).willReturn(Page.of(List.of(anonymousRequest()), FIRST_PAGE, 1));

        // when
        final var result = getAs(MINE_PATH, AccountRole.CLIENT);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, ServiceRequestListRest.class).getData())
                .extracting(ServiceRequestRest::getId).containsExactly(REQUEST_ID);
    }

    @Test
    void testGetMyServiceRequest_givenSomeoneElsesRequest_shouldReturnNotFound(final SoftAssertions softly) throws IOException {
        // given
        given(getMyUseCase.getMine(USER_ID, 99L)).willThrow(new ServiceRequestNotFoundException(99L));

        // when
        final var result = getAs(MINE_BY_ID_PATH, AccountRole.CLIENT, 99L);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(result).getCode()).isEqualTo("NOT_FOUND");
    }

    @Test
    void testGetMyServiceRequest_givenSessionWithoutAccount_shouldReturnUnauthorized() {
        // given
        given(getMyUseCase.getMine(USER_ID, REQUEST_ID)).willThrow(new UnauthenticatedException());

        // when
        final var result = getAs(MINE_BY_ID_PATH, AccountRole.CLIENT, REQUEST_ID);

        // then
        assertThat(result).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void testListOpenServiceRequests_givenContractor_shouldReturnListingsWithoutPersonalData(final SoftAssertions softly) throws IOException {
        // given
        given(listOpenUseCase.listOpen(USER_ID, NO_OPEN_FILTER, FIRST_PAGE)).willReturn(Page.of(List.of(listing()), FIRST_PAGE, 1));

        // when
        final var result = getAs(OPEN_PATH, AccountRole.CONTRACTOR);

        // then
        final var responseJson = json(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(responseJson).doesNotContain("\"client\"", "\"phone\"", "\"createdBy\"");
        softly.assertThat(body(result, ServiceRequestListingListRest.class).getData())
                .extracting(ServiceRequestListingRest::getDistrictId).containsExactly(7L);
    }

    @Test
    void testListOpenServiceRequests_givenClient_shouldReturnForbidden() {
        assertThat(getAs(OPEN_PATH, AccountRole.CLIENT)).hasStatus(HttpStatus.FORBIDDEN);
    }

    @Test
    void testListOpenServiceRequests_givenNoSession_shouldReturnUnauthorized() {
        assertThat(mockMvc.get().uri(OPEN_PATH).exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void testGetOpenServiceRequest_givenContractor_shouldReturnListing() {
        // given
        given(getOpenUseCase.getOpen(USER_ID, REQUEST_ID)).willReturn(listing());

        // when & then
        assertThat(getAs(OPEN_BY_ID_PATH, AccountRole.CONTRACTOR, REQUEST_ID))
                .hasStatusOk();
    }

    @Test
    void testListOpenServiceRequests_givenContractorNotApproved_shouldReturnForbiddenWithCode(final SoftAssertions softly) throws IOException {
        // given
        given(listOpenUseCase.listOpen(USER_ID, NO_OPEN_FILTER, FIRST_PAGE)).willThrow(new ContractorNotApprovedException(42L));

        // when
        final var result = getAs(OPEN_PATH, AccountRole.CONTRACTOR);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
        softly.assertThat(error(result).getCode()).isEqualTo("CONTRACTOR_NOT_APPROVED");
    }

    @Test
    void testGetOpenServiceRequest_givenClient_shouldReturnForbidden() {
        assertThat(getAs(OPEN_BY_ID_PATH, AccountRole.CLIENT, REQUEST_ID))
                .hasStatus(HttpStatus.FORBIDDEN);
    }

    @ParameterizedTest
    @EnumSource(value = AccountRole.class, names = {"CONSULTANT", "ADMIN"})
    void testListAllServiceRequests_givenStaff_shouldReturnRequests(final AccountRole role) {
        // given
        given(listAllUseCase.listAll(NO_ADMIN_FILTER, FIRST_PAGE)).willReturn(Page.of(List.of(anonymousRequest()), FIRST_PAGE, 1));

        // when & then
        assertThat(getAs(ADMIN_PATH, role)).hasStatusOk();
    }

    @Test
    void testListOpenServiceRequests_givenRepeatedFilters_shouldPassThemAsSets() {
        // given
        final var filter = new OpenServiceRequestFilter(
                Set.of(1L, 2L),
                new PlaceFilter(Set.of(1L), Set.of(3L)),
                new AvailabilityRange(LocalDate.parse("2026-12-01"), LocalDate.parse("2026-12-03"))
        );
        given(listOpenUseCase.listOpen(USER_ID, filter, FIRST_PAGE)).willReturn(Page.of(List.of(listing()), FIRST_PAGE, 1));

        // when
        final var result = getAs(OPEN_PATH
                + "?categoryId=1&categoryId=2&cityId=1&districtId=3&availableFrom=2026-12-01&availableTo=2026-12-03",
                AccountRole.CONTRACTOR);

        // then
        assertThat(result).hasStatusOk();
    }

    @Test
    void testListOpenServiceRequests_givenAvailableFromAfterAvailableTo_shouldReturnBadRequest() {
        assertThat(getAs(OPEN_PATH + "?availableFrom=2026-12-03&availableTo=2026-12-01", AccountRole.CONTRACTOR))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void testListMyServiceRequests_givenStatusAndPage_shouldReturnPageInfo(final SoftAssertions softly) throws IOException {
        // given
        final var page = new PageRequest(0, 1);
        final var filter = new MyServiceRequestFilter(Set.of(ServiceRequestStatus.NEW, ServiceRequestStatus.PRICED));
        given(listMyUseCase.listMine(USER_ID, filter, page)).willReturn(Page.of(List.of(anonymousRequest()), page, 2));

        // when
        final var result = getAs(MINE_PATH + "?status=NEW&status=PRICED&page=0&size=1", AccountRole.CLIENT);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, ServiceRequestListRest.class).getPage())
                .extracting(PageInfoRest::getTotalElements).isEqualTo(2L);
    }

    @Test
    void testListAllServiceRequests_givenClientFilters_shouldPassThem() {
        // given
        final var filter = new AdminServiceRequestFilter(
                Set.of(), Set.of(), NO_PLACE, ANY_TIME, 3L, new ClientSearch("Nowak"));
        given(listAllUseCase.listAll(filter, FIRST_PAGE)).willReturn(Page.of(List.of(anonymousRequest()), FIRST_PAGE, 1));

        // when
        final var result = getAs(ADMIN_PATH + "?clientId=3&client=Nowak", AccountRole.CONSULTANT);

        // then
        assertThat(result).hasStatusOk();
    }

    @Test
    void testListAllServiceRequests_givenOneCharacterClient_shouldReturnBadRequest() {
        assertThat(getAs(ADMIN_PATH + "?client=a", AccountRole.CONSULTANT)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void testListAllServiceRequests_givenContractor_shouldReturnForbidden() {
        assertThat(getAs(ADMIN_PATH, AccountRole.CONTRACTOR))
                .hasStatus(HttpStatus.FORBIDDEN);
    }

    @ParameterizedTest
    @EnumSource(value = AccountRole.class, names = {"CONSULTANT", "ADMIN"})
    void testGetServiceRequest_givenStaff_shouldReturnRequest(final AccountRole role) {
        // given
        given(getUseCase.get(REQUEST_ID)).willReturn(anonymousRequest());

        // when & then
        assertThat(getAs(ADMIN_BY_ID_PATH, role, REQUEST_ID)).hasStatusOk();
    }

    @Test
    void testGetServiceRequest_givenMissingRequest_shouldReturnNotFound() {
        // given
        given(getUseCase.get(5L)).willThrow(new ServiceRequestNotFoundException(5L));

        // when & then
        assertThat(getAs(ADMIN_BY_ID_PATH, AccountRole.ADMIN, 5L))
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @ParameterizedTest
    @ValueSource(strings = {"abc", "0", "-1"})
    void testGetServiceRequest_givenInvalidId_shouldReturnBadRequest(final String id, final SoftAssertions softly) throws IOException {
        // when
        final var result = getAs(ADMIN_BY_ID_PATH, AccountRole.ADMIN, id);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getCode()).isEqualTo("MALFORMED_REQUEST");
    }

    @Test
    void testCancelMyServiceRequest_givenReason_shouldReturnCancelledRequest(final SoftAssertions softly) throws IOException {
        // given
        given(cancelMineUseCase.cancelMine(USER_ID, REQUEST_ID, CANCEL_REASON)).willReturn(anonymousRequest());

        // when
        final var result = postJson(CANCEL_MINE_PATH, AccountRole.CLIENT, cancelBody, REQUEST_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, ServiceRequestRest.class).getId()).isEqualTo(REQUEST_ID);
    }

    @Test
    void testCancelMyServiceRequest_givenRequestNotOpen_shouldReturnConflict(final SoftAssertions softly) throws IOException {
        // given
        given(cancelMineUseCase.cancelMine(USER_ID, REQUEST_ID, CANCEL_REASON))
                .willThrow(new ServiceRequestNotCancellableException(REQUEST_ID));

        // when
        final var result = postJson(CANCEL_MINE_PATH, AccountRole.CLIENT, cancelBody, REQUEST_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error(result).getCode()).isEqualTo("SERVICE_REQUEST_NOT_CANCELLABLE");
    }

    @Test
    void testCancelMyServiceRequest_givenMissingReason_shouldReturnUnprocessableContent() throws IOException {
        // when
        final var result = postJson(CANCEL_MINE_PATH, AccountRole.CLIENT, missingReasonBody, REQUEST_ID);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        then(cancelMineUseCase).shouldHaveNoInteractions();
    }

    @Test
    void testCancelMyServiceRequest_givenNoSession_shouldReturnUnauthorized() throws IOException {
        // when
        final var result = mockMvc.post().uri(CANCEL_MINE_PATH, REQUEST_ID).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(cancelBody.getContentAsByteArray()).exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void testAdminCancelServiceRequest_givenConsultant_shouldReturnCancelledRequest() throws IOException {
        // given
        given(cancelUseCase.cancel(REQUEST_ID, CANCEL_REASON)).willReturn(anonymousRequest());

        // when
        final var result = postJson(ADMIN_CANCEL_PATH, AccountRole.CONSULTANT, cancelBody, REQUEST_ID);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testAdminCancelServiceRequest_givenClient_shouldReturnForbidden() throws IOException {
        // when
        final var result = postJson(ADMIN_CANCEL_PATH, AccountRole.CLIENT, cancelBody, REQUEST_ID);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    private static ServiceRequest anonymousRequest() {
        return new ServiceRequest(
                REQUEST_ID, 15L, ServiceRequestStatus.NEW, RequestChannel.WEB_FORM, 3L, DESCRIPTION, null, null,
                NotifyTarget.CLIENT,
                new ServiceRequestClient("Janina", "Nowak", "+48600123456", "ul. Lipowa", "12A", null, "20-001", 7L),
                null, null, null, EXPIRES_AT, null, null, CREATED_AT, CREATED_AT
        );
    }

    private static ServiceRequestListing listing() {
        return new ServiceRequestListing(
                REQUEST_ID, ServiceRequestStatus.NEW, 3L, DESCRIPTION, null, null, 7L, null, null, EXPIRES_AT, CREATED_AT
        );
    }

}
