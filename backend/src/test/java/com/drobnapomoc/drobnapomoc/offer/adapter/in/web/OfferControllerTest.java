package com.drobnapomoc.drobnapomoc.offer.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.AdminOffersApi;
import com.drobnapomoc.drobnapomoc.api.AdminOffersApiController;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApi;
import com.drobnapomoc.drobnapomoc.api.ContractorOffersApiController;
import com.drobnapomoc.drobnapomoc.api.OffersApi;
import com.drobnapomoc.drobnapomoc.api.OffersApiController;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.api.model.OfferRest;
import com.drobnapomoc.drobnapomoc.offer.application.command.SubmitOfferCommand;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AcceptOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AdminAcceptOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.AdminRejectOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetMyOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetMyServiceRequestOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.GetOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListMyOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListMyServiceRequestOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.ListServiceRequestOffersUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.RejectOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.SubmitOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.application.port.in.WithdrawOfferUseCase;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferContractor;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ActiveOfferAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ContractorNotApprovedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferFieldViolation;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotFoundException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferNotSubmittedException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OfferValidationException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.OwnServiceRequestOfferException;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ServiceRequestNotOpenException;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import org.assertj.core.api.SoftAssertions;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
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
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@WebMvcTest({
        ContractorOffersApiController.class,
        OffersApiController.class,
        AdminOffersApiController.class
})
@Import({
        ContractorOffersApiDelegateImpl.class,
        OffersApiDelegateImpl.class,
        AdminOffersApiDelegateImpl.class,
        OfferWebMapperImpl.class,
        OfferExceptionHandler.class
})
class OfferControllerTest extends BaseControllerTest {

    private static final String SUBMIT_PATH = BASE_PATH + ContractorOffersApi.PATH_SUBMIT_OFFER;
    private static final String MY_OFFERS_PATH = BASE_PATH + ContractorOffersApi.PATH_LIST_MY_OFFERS;
    private static final String MY_OFFER_BY_ID_PATH = BASE_PATH + ContractorOffersApi.PATH_GET_MY_OFFER;
    private static final String WITHDRAW_PATH = BASE_PATH + ContractorOffersApi.PATH_WITHDRAW_OFFER;
    private static final String MY_REQUEST_OFFERS_PATH = BASE_PATH + OffersApi.PATH_LIST_OFFERS_FOR_MY_SERVICE_REQUEST;
    private static final String MY_REQUEST_OFFER_BY_ID_PATH = BASE_PATH + OffersApi.PATH_GET_OFFER_FOR_MY_SERVICE_REQUEST;
    private static final String ACCEPT_PATH = BASE_PATH + OffersApi.PATH_ACCEPT_OFFER;
    private static final String REJECT_PATH = BASE_PATH + OffersApi.PATH_REJECT_OFFER;
    private static final String ADMIN_REQUEST_OFFERS_PATH = BASE_PATH + AdminOffersApi.PATH_LIST_OFFERS_FOR_SERVICE_REQUEST;
    private static final String ADMIN_OFFER_BY_ID_PATH = BASE_PATH + AdminOffersApi.PATH_GET_OFFER;
    private static final String ADMIN_ACCEPT_PATH = BASE_PATH + AdminOffersApi.PATH_ADMIN_ACCEPT_OFFER;
    private static final String ADMIN_REJECT_PATH = BASE_PATH + AdminOffersApi.PATH_ADMIN_REJECT_OFFER;

    private static final long REQUEST_ID = 1024L;
    private static final long OFFER_ID = 512L;
    private static final long CONTRACTOR_ID = 42L;
    private static final Instant PROPOSED_START = Instant.parse("2026-12-01T09:00:00Z");
    private static final Instant SUBMITTED_AT = Instant.parse("2026-11-28T15:30:00Z");

    @Value("classpath:json/offer/submit-offer/valid.json")
    private Resource validBody;

    @Value("classpath:json/offer/submit-offer/with-optional-fields.json")
    private Resource withOptionalFieldsBody;

    @Value("classpath:json/offer/submit-offer/invalid-price.json")
    private Resource invalidPriceBody;

    @MockitoBean
    private SubmitOfferUseCase submitUseCase;

    @MockitoBean
    private ListMyOffersUseCase listMyUseCase;

    @MockitoBean
    private GetMyOfferUseCase getMyUseCase;

    @MockitoBean
    private WithdrawOfferUseCase withdrawUseCase;

    @MockitoBean
    private ListMyServiceRequestOffersUseCase listForMyRequestUseCase;

    @MockitoBean
    private GetMyServiceRequestOfferUseCase getForMyRequestUseCase;

    @MockitoBean
    private AcceptOfferUseCase acceptUseCase;

    @MockitoBean
    private RejectOfferUseCase rejectUseCase;

    @MockitoBean
    private ListServiceRequestOffersUseCase listForRequestUseCase;

    @MockitoBean
    private GetOfferUseCase getUseCase;

    @MockitoBean
    private AdminAcceptOfferUseCase adminAcceptUseCase;

    @MockitoBean
    private AdminRejectOfferUseCase adminRejectUseCase;

    private static Offer sampleOffer(final OfferStatus status, final @Nullable DecisionChannel channel) {
        final var decidedAt = status == OfferStatus.SUBMITTED ? null : SUBMITTED_AT;
        return new Offer(
                OFFER_ID,
                REQUEST_ID,
                new OfferContractor(CONTRACTOR_ID, "Czesław", "Fachowiec"),
                12000L,
                PROPOSED_START,
                null,
                null,
                status,
                SUBMITTED_AT,
                decidedAt,
                channel
        );
    }

    @Test
    void testSubmitOffer_givenValidContractorRequest_shouldReturnCreatedAndOmitNullFields(final SoftAssertions softly) throws IOException {
        // given
        final var captor = ArgumentCaptor.forClass(SubmitOfferCommand.class);
        given(submitUseCase.submit(any(SubmitOfferCommand.class)))
                .willReturn(sampleOffer(OfferStatus.SUBMITTED, null));

        // when
        final var result = mockMvc.post()
                .uri(SUBMIT_PATH, REQUEST_ID)
                .with(loggedInAs("CONTRACTOR"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(validBody.getContentAsByteArray())
                .exchange();

        // then
        then(submitUseCase).should().submit(captor.capture());
        final var responseBody = body(result, OfferRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CREATED);
        softly.assertThat(json(result)).doesNotContain(":null", "\"decidedAt\"", "\"decidedVia\"", "\"message\"");
        softly.assertThat(captor.getValue().serviceRequestId()).isEqualTo(REQUEST_ID);
        softly.assertThat(captor.getValue().priceMinor()).isEqualTo(12000L);
        softly.assertThat(responseBody.getId()).isEqualTo(OFFER_ID);
        softly.assertThat(responseBody.getContractor().getFirstName()).isEqualTo("Czesław");
    }

    @Test
    void testSubmitOffer_givenOptionalFields_shouldForwardThemToUseCase(final SoftAssertions softly) throws IOException {
        // given
        final var captor = ArgumentCaptor.forClass(SubmitOfferCommand.class);
        given(submitUseCase.submit(any(SubmitOfferCommand.class)))
                .willReturn(sampleOffer(OfferStatus.SUBMITTED, null));

        // when
        final var result = mockMvc.post()
                .uri(SUBMIT_PATH, REQUEST_ID)
                .with(loggedInAs("CONTRACTOR"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(withOptionalFieldsBody.getContentAsByteArray())
                .exchange();

        // then
        then(submitUseCase).should().submit(captor.capture());
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CREATED);
        softly.assertThat(captor.getValue().estimatedDurationMinutes()).isEqualTo(90);
        softly.assertThat(captor.getValue().message()).isEqualTo("Mogę przyjechać punktualnie, mam zapasowe uszczelki.");
    }

    @Test
    void testSubmitOffer_givenClientRole_shouldReturnForbidden() throws IOException {
        // when
        final var result = mockMvc.post()
                .uri(SUBMIT_PATH, REQUEST_ID)
                .with(loggedInAs("CLIENT"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(validBody.getContentAsByteArray())
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testSubmitOffer_givenNoCsrf_shouldReturnForbidden() throws IOException {
        // when
        final var result = mockMvc.post()
                .uri(SUBMIT_PATH, REQUEST_ID)
                .with(loggedInAs("CONTRACTOR"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(validBody.getContentAsByteArray())
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testSubmitOffer_givenInvalidPrice_shouldReturnUnprocessableContent(final SoftAssertions softly) throws IOException {
        // when
        final var result = mockMvc.post()
                .uri(SUBMIT_PATH, REQUEST_ID)
                .with(loggedInAs("CONTRACTOR"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(invalidPriceBody.getContentAsByteArray())
                .exchange();

        // then
        final var error = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error.getCode()).isEqualTo("VALIDATION_FAILED");
    }

    @Test
    void testSubmitOffer_givenDomainValidationException_shouldReturnFieldErrors(final SoftAssertions softly) throws IOException {
        // given
        given(submitUseCase.submit(any(SubmitOfferCommand.class)))
                .willThrow(new OfferValidationException(List.of(
                        new OfferFieldViolation("proposedStart", "Proponowany termin nie może być w przeszłości.")
                )));

        // when
        final var result = mockMvc.post()
                .uri(SUBMIT_PATH, REQUEST_ID)
                .with(loggedInAs("CONTRACTOR"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(validBody.getContentAsByteArray())
                .exchange();

        // then
        final var error = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error.getCode()).isEqualTo("VALIDATION_FAILED");
        softly.assertThat(error.getErrors()).containsExactly(
                new FieldErrorRest("proposedStart", "Proponowany termin nie może być w przeszłości.")
        );
    }

    @Test
    void testSubmitOffer_givenConflictExceptions_shouldMapToExpectedErrorCodes(final SoftAssertions softly) throws IOException {
        // given & when & then
        assertSubmitConflict(new ServiceRequestNotOpenException(REQUEST_ID), "REQUEST_NOT_OPEN", softly);
        assertSubmitConflict(new ActiveOfferAlreadyExistsException(REQUEST_ID, CONTRACTOR_ID), "ACTIVE_OFFER_EXISTS", softly);
        assertSubmitConflict(new OwnServiceRequestOfferException(REQUEST_ID, CONTRACTOR_ID), "OWN_SERVICE_REQUEST", softly);
    }

    @Test
    void testSubmitOffer_givenContractorNotApproved_shouldReturnForbidden(final SoftAssertions softly) throws IOException {
        // given & when & then
        assertSubmitError(new ContractorNotApprovedException(CONTRACTOR_ID), HttpStatus.FORBIDDEN, "CONTRACTOR_NOT_APPROVED", softly);
    }

    private void assertSubmitConflict(
            final RuntimeException exception,
            final String expectedCode,
            final SoftAssertions softly
    ) throws IOException {
        assertSubmitError(exception, HttpStatus.CONFLICT, expectedCode, softly);
    }

    private void assertSubmitError(
            final RuntimeException exception,
            final HttpStatus expectedStatus,
            final String expectedCode,
            final SoftAssertions softly
    ) throws IOException {
        given(submitUseCase.submit(any(SubmitOfferCommand.class))).willThrow(exception);

        final var result = mockMvc.post()
                .uri(SUBMIT_PATH, REQUEST_ID)
                .with(loggedInAs("CONTRACTOR"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(validBody.getContentAsByteArray())
                .exchange();

        softly.assertThat(status(result)).isEqualTo(expectedStatus);
        softly.assertThat(error(result).getCode()).isEqualTo(expectedCode);
    }

    @Test
    void testListMyOffers_givenStatusFilter_shouldPassDomainStatusToUseCase(final SoftAssertions softly) throws IOException {
        // given
        given(listMyUseCase.listMine(OfferStatus.SUBMITTED))
                .willReturn(List.of(sampleOffer(OfferStatus.SUBMITTED, null)));

        // when
        final var result = mockMvc.get()
                .uri(MY_OFFERS_PATH)
                .param("status", "SUBMITTED")
                .with(loggedInAs("CONTRACTOR"))
                .exchange();

        // then
        final var offers = List.of(body(result, OfferRest[].class));
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(offers).extracting(OfferRest::getId).containsExactly(OFFER_ID);
    }

    @Test
    void testListMyOffers_givenInvalidStatusParam_shouldReturnBadRequest(final SoftAssertions softly) throws IOException {
        // when
        final var result = mockMvc.get()
                .uri(MY_OFFERS_PATH)
                .param("status", "INVALID_STATUS")
                .with(loggedInAs("CONTRACTOR"))
                .exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getCode()).isEqualTo("MALFORMED_REQUEST");
    }

    @Test
    void testGetMyOffer_givenValidId_shouldReturnOffer(final SoftAssertions softly) throws IOException {
        // given
        given(getMyUseCase.getMine(OFFER_ID)).willReturn(sampleOffer(OfferStatus.SUBMITTED, null));

        // when
        final var result = mockMvc.get()
                .uri(MY_OFFER_BY_ID_PATH, OFFER_ID)
                .with(loggedInAs("CONTRACTOR"))
                .exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, OfferRest.class).getId()).isEqualTo(OFFER_ID);
    }

    @ParameterizedTest
    @ValueSource(strings = {"0", "-5", "abc"})
    void testGetMyOffer_givenInvalidPathId_shouldReturnNotFound(final String rawId, final SoftAssertions softly) throws IOException {
        // when
        final var result = mockMvc.get()
                .uri(BASE_PATH + "/offers/mine/" + rawId)
                .with(loggedInAs("CONTRACTOR"))
                .exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(result).getCode()).isEqualTo("NOT_FOUND");
    }

    @Test
    void testWithdrawOffer_givenNotSubmitted_shouldReturnConflict(final SoftAssertions softly) throws IOException {
        // given
        given(withdrawUseCase.withdraw(OFFER_ID)).willThrow(new OfferNotSubmittedException(OFFER_ID));

        // when
        final var result = mockMvc.post()
                .uri(WITHDRAW_PATH, OFFER_ID)
                .with(loggedInAs("CONTRACTOR"))
                .with(csrf())
                .exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error(result).getCode()).isEqualTo("OFFER_NOT_SUBMITTED");
    }

    @Test
    void testClientEndpoints_givenAuthenticatedClient_shouldReturnExpectedResponses(final SoftAssertions softly) {
        // given
        final var submitted = sampleOffer(OfferStatus.SUBMITTED, null);
        final var accepted = sampleOffer(OfferStatus.ACCEPTED, DecisionChannel.APP);
        final var rejected = sampleOffer(OfferStatus.REJECTED, DecisionChannel.APP);
        given(listForMyRequestUseCase.listForMyServiceRequest(REQUEST_ID)).willReturn(List.of(submitted));
        given(getForMyRequestUseCase.getForMyServiceRequest(REQUEST_ID, OFFER_ID)).willReturn(submitted);
        given(acceptUseCase.accept(REQUEST_ID, OFFER_ID)).willReturn(accepted);
        given(rejectUseCase.reject(REQUEST_ID, OFFER_ID)).willReturn(rejected);

        // when
        final var listResult = mockMvc.get().uri(MY_REQUEST_OFFERS_PATH, REQUEST_ID).with(loggedInAs("CLIENT")).exchange();
        final var getResult = mockMvc.get().uri(MY_REQUEST_OFFER_BY_ID_PATH, REQUEST_ID, OFFER_ID).with(loggedInAs("CLIENT")).exchange();
        final var acceptResult = mockMvc.post().uri(ACCEPT_PATH, REQUEST_ID, OFFER_ID).with(loggedInAs("CLIENT")).with(csrf()).exchange();
        final var rejectResult = mockMvc.post().uri(REJECT_PATH, REQUEST_ID, OFFER_ID).with(loggedInAs("CLIENT")).with(csrf()).exchange();

        // then
        softly.assertThat(status(listResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(getResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(acceptResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(rejectResult)).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testAdminEndpoints_givenConsultantRole_shouldReturnExpectedResponses(final SoftAssertions softly) {
        // given
        final var submitted = sampleOffer(OfferStatus.SUBMITTED, null);
        final var accepted = sampleOffer(OfferStatus.ACCEPTED, DecisionChannel.CONSULTANT);
        final var rejected = sampleOffer(OfferStatus.REJECTED, DecisionChannel.CONSULTANT);
        given(listForRequestUseCase.listForServiceRequest(REQUEST_ID)).willReturn(List.of(submitted));
        given(getUseCase.get(OFFER_ID)).willReturn(submitted);
        given(adminAcceptUseCase.adminAccept(REQUEST_ID, OFFER_ID)).willReturn(accepted);
        given(adminRejectUseCase.adminReject(REQUEST_ID, OFFER_ID)).willReturn(rejected);

        // when
        final var listResult = mockMvc.get().uri(ADMIN_REQUEST_OFFERS_PATH, REQUEST_ID).with(loggedInAs("CONSULTANT")).exchange();
        final var getResult = mockMvc.get().uri(ADMIN_OFFER_BY_ID_PATH, OFFER_ID).with(loggedInAs("CONSULTANT")).exchange();
        final var acceptResult = mockMvc.post().uri(ADMIN_ACCEPT_PATH, REQUEST_ID, OFFER_ID).with(loggedInAs("CONSULTANT")).with(csrf()).exchange();
        final var rejectResult = mockMvc.post().uri(ADMIN_REJECT_PATH, REQUEST_ID, OFFER_ID).with(loggedInAs("CONSULTANT")).with(csrf()).exchange();

        // then
        softly.assertThat(status(listResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(getResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(acceptResult)).isEqualTo(HttpStatus.OK);
        softly.assertThat(status(rejectResult)).isEqualTo(HttpStatus.OK);
    }

    @Test
    void testAdminEndpoints_givenClientRole_shouldReturnForbidden() {
        // when
        final var result = mockMvc.get()
                .uri(ADMIN_OFFER_BY_ID_PATH, OFFER_ID)
                .with(loggedInAs("CLIENT"))
                .exchange();

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testGetOffer_givenMissingOffer_shouldReturnNotFound(final SoftAssertions softly) throws IOException {
        // given
        given(getUseCase.get(OFFER_ID)).willThrow(OfferNotFoundException.offer(OFFER_ID));

        // when
        final var result = mockMvc.get()
                .uri(ADMIN_OFFER_BY_ID_PATH, OFFER_ID)
                .with(loggedInAs("ADMIN"))
                .exchange();

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(result).getCode()).isEqualTo("NOT_FOUND");
    }
}
