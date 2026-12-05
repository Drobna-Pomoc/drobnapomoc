package com.drobnapomoc.drobnapomoc.caregiver.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.CaregiversApi;
import com.drobnapomoc.drobnapomoc.api.CaregiversApiController;
import com.drobnapomoc.drobnapomoc.api.ClientCaregiversApi;
import com.drobnapomoc.drobnapomoc.api.ClientCaregiversApiController;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkListRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverClientLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.CaregiverLinkStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkListRest;
import com.drobnapomoc.drobnapomoc.api.model.ClientCaregiverLinkRest;
import com.drobnapomoc.drobnapomoc.api.model.FieldErrorRest;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.RequestCaregiverLinkCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.command.UpdateCaregiverClientCommand;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.AcceptCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.GetMyClientUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.ListMyCaregiversUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.ListMyClientsUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RejectCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RequestCaregiverLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RevokeMyCaregiverUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.RevokeMyClientLinkUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.in.UpdateMyClientUseCase;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkNotFoundException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverLinkStateConflictException;
import com.drobnapomoc.drobnapomoc.caregiver.domain.exception.CaregiverValidationException;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.exception.FieldViolation;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.util.List;

import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.APARTMENT_NUMBER;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CAREGIVER_ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.CLIENT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.DISTRICT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.HOUSE_NUMBER;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.LINK_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.POSTAL_CODE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_FIRST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_LAST_NAME;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_PHONE;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.STREET;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.UPDATED_DISTRICT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.caregiverLink;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.clientLink;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@WebMvcTest({
        CaregiversApiController.class,
        ClientCaregiversApiController.class
})
@Import({
        CaregiversApiDelegateImpl.class,
        ClientCaregiversApiDelegateImpl.class,
        CaregiverWebMapperImpl.class,
        CaregiverExceptionHandler.class
})
class CaregiverControllerTest extends BaseControllerTest {

    private static final String MY_CLIENTS_PATH = BASE_PATH + CaregiversApi.PATH_LIST_MY_CLIENTS;
    private static final String MY_CLIENT_PATH = BASE_PATH + CaregiversApi.PATH_GET_MY_CLIENT;
    private static final String MY_CAREGIVERS_PATH = BASE_PATH + ClientCaregiversApi.PATH_LIST_MY_CAREGIVERS;
    private static final String ACCEPT_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_ACCEPT_CAREGIVER_LINK;
    private static final String REJECT_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_REJECT_CAREGIVER_LINK;
    private static final String REVOKE_CAREGIVER_PATH = BASE_PATH + ClientCaregiversApi.PATH_REVOKE_MY_CAREGIVER;

    @Value("classpath:json/caregiver/request-link/valid.json")
    private Resource validRequestLinkBody;

    @Value("classpath:json/caregiver/request-link/invalid-phone.json")
    private Resource invalidPhoneBody;

    @Value("classpath:json/caregiver/update-client/valid.json")
    private Resource validUpdateClientBody;

    @Value("classpath:json/caregiver/update-client/missing-street.json")
    private Resource missingStreetBody;

    @Value("classpath:json/caregiver/update-client/blank-first-name.json")
    private Resource blankFirstNameBody;

    @MockitoBean
    private RequestCaregiverLinkUseCase requestLinkUseCase;

    @MockitoBean
    private ListMyClientsUseCase listMyClientsUseCase;

    @MockitoBean
    private GetMyClientUseCase getMyClientUseCase;

    @MockitoBean
    private UpdateMyClientUseCase updateMyClientUseCase;

    @MockitoBean
    private RevokeMyClientLinkUseCase revokeMyClientLinkUseCase;

    @MockitoBean
    private ListMyCaregiversUseCase listMyCaregiversUseCase;

    @MockitoBean
    private AcceptCaregiverLinkUseCase acceptCaregiverLinkUseCase;

    @MockitoBean
    private RejectCaregiverLinkUseCase rejectCaregiverLinkUseCase;

    @MockitoBean
    private RevokeMyCaregiverUseCase revokeMyCaregiverUseCase;

    @Test
    void testRequestCaregiverLink_givenValidInputAndCaregiverRole_shouldReturnCreatedOmittingNulls(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(requestLinkUseCase.requestLink(USER_ID, new RequestCaregiverLinkCommand(
                SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE, STREET, HOUSE_NUMBER,
                APARTMENT_NUMBER, POSTAL_CODE, DISTRICT_ID)))
                .willReturn(caregiverLink(CaregiverLinkStatus.PENDING));

        // when
        final var result = postJson(MY_CLIENTS_PATH, AccountRole.CAREGIVER, validRequestLinkBody);

        // then
        final var response = body(result, CaregiverClientLinkRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CREATED);
        softly.assertThat(response.getId()).isEqualTo(LINK_ID);
        softly.assertThat(response.getClientId()).isEqualTo(CLIENT_ID);
        softly.assertThat(response.getStatus()).isEqualTo(CaregiverLinkStatusRest.PENDING);
        softly.assertThat(response.getClient().getHasAccount()).isFalse();
        softly.assertThat(json(result)).doesNotContain(":null", "\"decidedAt\"", "\"revokedAt\"");
    }

    @Test
    void testRequestCaregiverLink_givenClientRoleWithoutCaregiver_shouldReturnForbidden() throws IOException {
        // when
        final var result = postJson(MY_CLIENTS_PATH, AccountRole.CLIENT, validRequestLinkBody);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.FORBIDDEN);
        then(requestLinkUseCase).shouldHaveNoInteractions();
    }

    @Test
    void testRequestCaregiverLink_givenInvalidPhone_shouldReturnUnprocessableContent() throws IOException {
        // when
        final var result = postJson(MY_CLIENTS_PATH, AccountRole.CAREGIVER, invalidPhoneBody);

        // then
        assertThat(status(result)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        then(requestLinkUseCase).shouldHaveNoInteractions();
    }

    @Test
    void testRequestCaregiverLink_givenDuplicateLink_shouldReturnConflictWithCode(final SoftAssertions softly) throws IOException {
        // given
        given(requestLinkUseCase.requestLink(USER_ID, new RequestCaregiverLinkCommand(
                SENIOR_FIRST_NAME, SENIOR_LAST_NAME, SENIOR_PHONE, STREET, HOUSE_NUMBER,
                APARTMENT_NUMBER, POSTAL_CODE, DISTRICT_ID)))
                .willThrow(new CaregiverLinkAlreadyExistsException(CAREGIVER_ACCOUNT_ID));

        // when
        final var result = postJson(MY_CLIENTS_PATH, AccountRole.CAREGIVER, validRequestLinkBody);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(error(result).getCode()).isEqualTo("CAREGIVER_LINK_ALREADY_EXISTS");
    }

    @Test
    void testListMyClients_givenStatusFilter_shouldReturnFilteredList() throws IOException {
        // given
        given(listMyClientsUseCase.listMyClients(USER_ID, CaregiverLinkStatus.ACTIVE))
                .willReturn(List.of(caregiverLink(CaregiverLinkStatus.ACTIVE)));

        // when
        final var result = getAs(MY_CLIENTS_PATH + "?status=ACTIVE", AccountRole.CAREGIVER);

        // then
        assertThat(body(result, CaregiverClientLinkListRest.class).getData())
                .extracting(CaregiverClientLinkRest::getStatus)
                .containsExactly(CaregiverLinkStatusRest.ACTIVE);
    }

    @Test
    void testListMyClients_givenUnknownStatus_shouldReturnBadRequest(final SoftAssertions softly) throws IOException {
        // when
        final var result = getAs(MY_CLIENTS_PATH + "?status=INVALID", AccountRole.CAREGIVER);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(result).getCode()).isEqualTo("MALFORMED_REQUEST");
    }

    @Test
    void testGetMyClient_givenMissingOrNonNumericId_shouldReturnNotFoundOrBadRequest(final SoftAssertions softly) throws IOException {
        // given
        given(getMyClientUseCase.getMyClient(USER_ID, LINK_ID)).willThrow(new CaregiverLinkNotFoundException(LINK_ID));

        // when
        final var missing = getAs(MY_CLIENT_PATH, AccountRole.CAREGIVER, LINK_ID);
        final var badId = getAs(MY_CLIENT_PATH, AccountRole.CAREGIVER, "abc");

        // then
        softly.assertThat(status(missing)).isEqualTo(HttpStatus.NOT_FOUND);
        softly.assertThat(error(missing).getCode()).isEqualTo("NOT_FOUND");
        softly.assertThat(status(badId)).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void testUpdateMyClient_givenValidInput_shouldReturnUpdatedLink(final SoftAssertions softly) throws IOException {
        // given
        given(updateMyClientUseCase.updateMyClient(USER_ID, new UpdateCaregiverClientCommand(
                LINK_ID, SENIOR_FIRST_NAME, "Nowak-Kowalska", "ul. Długa", "8", "2", "20-002", UPDATED_DISTRICT_ID)))
                .willReturn(caregiverLink(CaregiverLinkStatus.ACTIVE));

        // when
        final var result = putJson(MY_CLIENT_PATH, AccountRole.CAREGIVER, validUpdateClientBody, LINK_ID);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, CaregiverClientLinkRest.class).getStatus()).isEqualTo(CaregiverLinkStatusRest.ACTIVE);
    }

    @Test
    void testUpdateMyClient_givenMissingStreetOrDomainValidation_shouldReturnUnprocessableContent(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(updateMyClientUseCase.updateMyClient(USER_ID, new UpdateCaregiverClientCommand(
                LINK_ID, "   ", SENIOR_LAST_NAME, "ul. Długa", "8", null, "20-002", UPDATED_DISTRICT_ID)))
                .willThrow(new CaregiverValidationException(List.of(
                        new FieldViolation("firstName", "Pole nie może być puste."))));

        // when
        final var missingStreet = putJson(MY_CLIENT_PATH, AccountRole.CAREGIVER, missingStreetBody, LINK_ID);
        final var domainError = putJson(MY_CLIENT_PATH, AccountRole.CAREGIVER, blankFirstNameBody, LINK_ID);

        // then
        softly.assertThat(status(missingStreet)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(status(domainError)).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
        softly.assertThat(error(domainError).getErrors())
                .extracting(FieldErrorRest::getField)
                .containsExactly("firstName");
    }

    @Test
    void testRevokeMyClientLink_givenActiveLinkAndNoCsrf_shouldReturnRevokedOrForbidden(final SoftAssertions softly) throws IOException {
        // given
        given(revokeMyClientLinkUseCase.revokeMyClientLink(USER_ID, LINK_ID))
                .willReturn(caregiverLink(CaregiverLinkStatus.REVOKED));

        // when
        final var revoked = deleteAction(MY_CLIENT_PATH, AccountRole.CAREGIVER, LINK_ID);
        final var noCsrf = mockMvc.delete()
                .uri(MY_CLIENT_PATH, LINK_ID)
                .with(loggedInAs(AccountRole.CAREGIVER))
                .exchange();

        // then
        softly.assertThat(status(revoked)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(revoked, CaregiverClientLinkRest.class).getStatus()).isEqualTo(CaregiverLinkStatusRest.REVOKED);
        softly.assertThat(status(noCsrf)).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void testClientCaregiverEndpoints_givenAuthenticatedClient_shouldListAcceptRejectAndRevoke(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(listMyCaregiversUseCase.listMyCaregivers(USER_ID, null)).willReturn(List.of(clientLink(CaregiverLinkStatus.PENDING)));
        given(acceptCaregiverLinkUseCase.acceptCaregiverLink(USER_ID, LINK_ID)).willReturn(clientLink(CaregiverLinkStatus.ACTIVE));
        given(rejectCaregiverLinkUseCase.rejectCaregiverLink(USER_ID, LINK_ID)).willReturn(clientLink(CaregiverLinkStatus.REJECTED));
        given(revokeMyCaregiverUseCase.revokeMyCaregiver(USER_ID, LINK_ID)).willReturn(clientLink(CaregiverLinkStatus.REVOKED));

        // when
        final var listResult = getAs(MY_CAREGIVERS_PATH, AccountRole.CLIENT);
        final var acceptResult = postAction(ACCEPT_CAREGIVER_PATH, AccountRole.CLIENT, LINK_ID);
        final var rejectResult = postAction(REJECT_CAREGIVER_PATH, AccountRole.CLIENT, LINK_ID);
        final var revokeResult = deleteAction(REVOKE_CAREGIVER_PATH, AccountRole.CLIENT, LINK_ID);
        final var anonymousResult = mockMvc.get().uri(MY_CAREGIVERS_PATH).exchange();

        // then
        softly.assertThat(body(listResult, ClientCaregiverLinkListRest.class).getData())
                .extracting(ClientCaregiverLinkRest::getStatus)
                .containsExactly(CaregiverLinkStatusRest.PENDING);
        softly.assertThat(body(acceptResult, ClientCaregiverLinkRest.class).getStatus())
                .isEqualTo(CaregiverLinkStatusRest.ACTIVE);
        softly.assertThat(body(rejectResult, ClientCaregiverLinkRest.class).getStatus())
                .isEqualTo(CaregiverLinkStatusRest.REJECTED);
        softly.assertThat(body(revokeResult, ClientCaregiverLinkRest.class).getStatus())
                .isEqualTo(CaregiverLinkStatusRest.REVOKED);
        softly.assertThat(status(anonymousResult)).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void testAcceptCaregiverLink_givenStateConflict_shouldReturnConflictWithMessage(final SoftAssertions softly) throws IOException {
        // given
        given(acceptCaregiverLinkUseCase.acceptCaregiverLink(USER_ID, LINK_ID))
                .willThrow(new CaregiverLinkStateConflictException(
                        CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING));

        // when
        final var result = postAction(ACCEPT_CAREGIVER_PATH, AccountRole.CLIENT, LINK_ID);

        // then
        final var err = error(result);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.CONFLICT);
        softly.assertThat(err.getCode()).isEqualTo("CAREGIVER_LINK_STATE_CONFLICT");
        softly.assertThat(err.getMessage()).isEqualTo(CaregiverLinkStateConflictException.DECISION_REQUIRES_PENDING);
    }
}
