package com.drobnapomoc.drobnapomoc.consent.adapter.in.web;

import com.drobnapomoc.drobnapomoc.BaseControllerTest;
import com.drobnapomoc.drobnapomoc.api.AdminConsentsApi;
import com.drobnapomoc.drobnapomoc.api.AdminConsentsApiController;
import com.drobnapomoc.drobnapomoc.api.ConsentsApi;
import com.drobnapomoc.drobnapomoc.api.ConsentsApiController;
import com.drobnapomoc.drobnapomoc.api.model.ConsentListRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentPolicyRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentSourceRest;
import com.drobnapomoc.drobnapomoc.api.model.ConsentTypeRest;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.GetConsentPolicyUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.ListAllConsentsUseCase;
import com.drobnapomoc.drobnapomoc.consent.application.port.in.ListMyConsentsUseCase;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.util.List;
import java.util.Objects;

import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CAREGIVER_CLAUSE;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CLIENT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.DATA_PROCESSING_CLAUSE;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.EFFECTIVE_FROM;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.POLICY_VERSION;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.WITHDRAWN_AT;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.activeDataProcessingConsent;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.caregiverConsent;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.samplePolicy;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@WebMvcTest({ConsentsApiController.class, AdminConsentsApiController.class})
@Import({
        ConsentsApiDelegateImpl.class,
        AdminConsentsApiDelegateImpl.class,
        ConsentWebMapperImpl.class,
        ConsentExceptionHandler.class
})
class ConsentControllerTest extends BaseControllerTest {

    private static final String POLICY_PATH = BASE_PATH + ConsentsApi.PATH_GET_CONSENT_POLICY;
    private static final String MINE_PATH = BASE_PATH + ConsentsApi.PATH_LIST_MY_CONSENTS;
    private static final String ADMIN_PATH = BASE_PATH + AdminConsentsApi.PATH_LIST_ALL_CONSENTS;

    @MockitoBean
    private GetConsentPolicyUseCase getConsentPolicyUseCase;

    @MockitoBean
    private ListMyConsentsUseCase listMyConsentsUseCase;

    @MockitoBean
    private ListAllConsentsUseCase listAllConsentsUseCase;

    @Test
    void testGetConsentPolicy_givenAnonymousVisitor_shouldReturnActivePolicy(final SoftAssertions softly) throws IOException {
        // given
        given(getConsentPolicyUseCase.getPolicy()).willReturn(samplePolicy());

        // when
        final var result = getAnonymous(POLICY_PATH);

        // then
        final var body = body(result, ConsentPolicyRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body.getPolicyVersion()).isEqualTo(POLICY_VERSION);
        softly.assertThat(body.getEffectiveFrom()).isEqualTo(EFFECTIVE_FROM);
        softly.assertThat(body.getDataProcessingClause()).isEqualTo(DATA_PROCESSING_CLAUSE);
        softly.assertThat(body.getCaregiverRepresentationClause()).isEqualTo(CAREGIVER_CLAUSE);
    }

    @Test
    void testListMyConsents_givenAuthenticatedUserAndTypeFilter_shouldReturnConsentsOmittingNulls(
            final SoftAssertions softly
    ) throws IOException {
        // given
        given(listMyConsentsUseCase.listMine(USER_ID, ConsentType.DATA_PROCESSING))
                .willReturn(List.of(activeDataProcessingConsent()));

        // when
        final var result = getAs(MINE_PATH + "?type=DATA_PROCESSING", AccountRole.CLIENT);

        // then
        final var responseJson = json(result);
        final var body = body(result, ConsentListRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(responseJson).doesNotContain("\"clientId\"", "\"recordedBy\"", "\"withdrawnAt\"", "\"page\"");
        softly.assertThat(body.getData()).hasSize(1);
        softly.assertThat(body.getData().getFirst().getType()).isEqualTo(ConsentTypeRest.DATA_PROCESSING);
        softly.assertThat(body.getData().getFirst().getSource()).isEqualTo(ConsentSourceRest.ACCOUNT_REGISTRATION);
    }

    @Test
    void testListMyConsents_givenAnonymousOrInvalidType_shouldReturnUnauthorizedOrBadRequest(
            final SoftAssertions softly
    ) throws IOException {
        // when
        final var anonymous = getAnonymous(MINE_PATH);
        final var badType = getAs(MINE_PATH + "?type=NOT_A_TYPE", AccountRole.CLIENT);

        // then
        softly.assertThat(status(anonymous)).isEqualTo(HttpStatus.UNAUTHORIZED);
        softly.assertThat(error(anonymous).getCode()).isEqualTo("UNAUTHENTICATED");
        softly.assertThat(status(badType)).isEqualTo(HttpStatus.BAD_REQUEST);
        softly.assertThat(error(badType).getCode()).isEqualTo("MALFORMED_REQUEST");
        then(listMyConsentsUseCase).shouldHaveNoInteractions();
    }

    @Test
    void testListAllConsents_givenConsultantWithFiltersAndPagination_shouldReturnPagedConsents(
            final SoftAssertions softly
    ) throws IOException {
        // given
        final var filter = new ConsentFilter(
                ACCOUNT_ID, CLIENT_ID, ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE);
        final var pageRequest = new PageRequest(1, 5);
        given(listAllConsentsUseCase.listAll(filter, pageRequest))
                .willReturn(Page.of(List.of(caregiverConsent(WITHDRAWN_AT)), pageRequest, 6L));

        // when
        final var result = getAs(
                ADMIN_PATH + "?accountId={accountId}&clientId={clientId}&type=CAREGIVER_REPRESENTATION&source=PHONE&page=1&size=5",
                AccountRole.CONSULTANT, ACCOUNT_ID, CLIENT_ID);

        // then
        final var body = body(result, ConsentListRest.class);
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body.getData()).hasSize(1);
        softly.assertThat(body.getData().getFirst().getWithdrawnAt()).isNotNull();
        softly.assertThat(body.getPage()).isNotNull();
        final var page = Objects.requireNonNull(body.getPage());
        softly.assertThat(page.getNumber()).isEqualTo(1);
        softly.assertThat(page.getSize()).isEqualTo(5);
        softly.assertThat(page.getTotalElements()).isEqualTo(6L);
        softly.assertThat(page.getTotalPages()).isEqualTo(2);
    }

    @Test
    void testListAllConsents_givenAdmin_shouldBeAllowed(final SoftAssertions softly) throws IOException {
        // given
        final var filter = new ConsentFilter(null, null, null, null);
        final var pageRequest = new PageRequest(0, PageRequest.DEFAULT_SIZE);
        given(listAllConsentsUseCase.listAll(filter, pageRequest))
                .willReturn(Page.of(List.of(), pageRequest, 0L));

        // when
        final var result = getAs(ADMIN_PATH, AccountRole.ADMIN);

        // then
        softly.assertThat(status(result)).isEqualTo(HttpStatus.OK);
        softly.assertThat(body(result, ConsentListRest.class).getData()).isEmpty();
    }

    @Test
    void testListAllConsents_givenClientOrContractor_shouldReturnForbidden(final SoftAssertions softly) throws IOException {
        // when
        final var clientResult = getAs(ADMIN_PATH, AccountRole.CLIENT);
        final var contractorResult = getAs(ADMIN_PATH, AccountRole.CONTRACTOR);

        // then
        softly.assertThat(status(clientResult)).isEqualTo(HttpStatus.FORBIDDEN);
        softly.assertThat(error(clientResult).getCode()).isEqualTo("ACCESS_DENIED");
        softly.assertThat(status(contractorResult)).isEqualTo(HttpStatus.FORBIDDEN);
        softly.assertThat(error(contractorResult).getCode()).isEqualTo("ACCESS_DENIED");
        then(listAllConsentsUseCase).shouldHaveNoInteractions();
    }
}
