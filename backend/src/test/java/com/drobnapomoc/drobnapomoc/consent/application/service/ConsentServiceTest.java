package com.drobnapomoc.drobnapomoc.consent.application.service;

import com.drobnapomoc.drobnapomoc.consent.application.ConsentProperties;
import com.drobnapomoc.drobnapomoc.consent.application.command.RecordConsentCommand;
import com.drobnapomoc.drobnapomoc.consent.application.port.out.ConsentRepository;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.consent.domain.NewConsent;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CAREGIVER_CLAUSE;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CLIENT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CONSENT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CONSULTANT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.DATA_PROCESSING_CLAUSE;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.EFFECTIVE_FROM;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.GIVEN_AT;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.POLICY_VERSION;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.WITHDRAWN_AT;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.activeDataProcessingConsent;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.caregiverConsent;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.samplePolicy;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@ExtendWith({MockitoExtension.class, SoftAssertionsExtension.class})
class ConsentServiceTest {

    @Mock
    private ConsentRepository repository;

    private ConsentService service;

    @BeforeEach
    void setUp() {
        final var properties = new ConsentProperties(
                POLICY_VERSION, EFFECTIVE_FROM, DATA_PROCESSING_CLAUSE, CAREGIVER_CLAUSE);
        service = new ConsentService(repository, properties, Clock.fixed(GIVEN_AT, ZoneOffset.UTC));
    }

    @Test
    void testRecord_givenNullGivenAt_shouldUseClockAndConfiguredPolicyVersion() {
        // given
        final var expected = new NewConsent(
                ConsentType.DATA_PROCESSING, ConsentSource.ACCOUNT_REGISTRATION,
                ACCOUNT_ID, null, null, POLICY_VERSION, GIVEN_AT);
        final var stored = activeDataProcessingConsent();
        given(repository.create(expected)).willReturn(stored);

        // when
        final var result = service.record(new RecordConsentCommand(
                ConsentType.DATA_PROCESSING, ConsentSource.ACCOUNT_REGISTRATION, ACCOUNT_ID, null, null, null));

        // then
        assertThat(result).isEqualTo(stored);
    }

    @Test
    void testRecord_givenExplicitGivenAt_shouldPreserveProvidedTimestamp() {
        // given
        final var explicitAt = Instant.parse("2026-11-29T12:30:00Z");
        final var expected = new NewConsent(
                ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE,
                ACCOUNT_ID, CLIENT_ID, CONSULTANT_ID, POLICY_VERSION, explicitAt);
        final var stored = caregiverConsent(null);
        given(repository.create(expected)).willReturn(stored);

        // when
        final var result = service.record(new RecordConsentCommand(
                ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE,
                ACCOUNT_ID, CLIENT_ID, CONSULTANT_ID, explicitAt));

        // then
        assertThat(result).isEqualTo(stored);
    }

    @Test
    void testWithdraw_givenConsentIdAndTimestamp_shouldDelegateToRepository(final SoftAssertions softly) {
        // given
        given(repository.withdraw(CONSENT_ID, WITHDRAWN_AT)).willReturn(true).willReturn(false);

        // when & then
        softly.assertThat(service.withdraw(CONSENT_ID, WITHDRAWN_AT)).isTrue();
        softly.assertThat(service.withdraw(CONSENT_ID, WITHDRAWN_AT)).isFalse();
    }

    @Test
    void testGetPolicy_givenConfiguredProperties_shouldReturnPolicy() {
        assertThat(service.getPolicy()).isEqualTo(samplePolicy());
    }

    @Test
    void testListMine_givenAuthenticatedUser_shouldQueryForAccountAndOptionalType(final SoftAssertions softly) {
        // given
        final var consent = activeDataProcessingConsent();
        given(repository.findForAccount(ACCOUNT_ID, null)).willReturn(List.of(consent));
        given(repository.findForAccount(ACCOUNT_ID, ConsentType.DATA_PROCESSING)).willReturn(List.of(consent));

        // when & then
        softly.assertThat(service.listMine(ACCOUNT_ID, null)).containsExactly(consent);
        softly.assertThat(service.listMine(ACCOUNT_ID, ConsentType.DATA_PROCESSING)).containsExactly(consent);
    }

    @Test
    void testListAll_givenFilterAndPageRequest_shouldDelegateToRepository() {
        // given
        final var filter = new ConsentFilter(ACCOUNT_ID, CLIENT_ID, ConsentType.DATA_PROCESSING, ConsentSource.WEB_FORM);
        final var pageRequest = new PageRequest(0, 20);
        final var page = Page.of(List.of(activeDataProcessingConsent()), pageRequest, 1L);
        given(repository.findAll(filter, pageRequest)).willReturn(page);

        // when & then
        assertThat(service.listAll(filter, pageRequest)).isEqualTo(page);
    }
}
