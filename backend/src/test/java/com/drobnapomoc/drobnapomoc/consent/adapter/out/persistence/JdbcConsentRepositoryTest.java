package com.drobnapomoc.drobnapomoc.consent.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.consent.domain.NewConsent;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

import java.time.Instant;

import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.POLICY_VERSION;
import static org.assertj.core.api.Assertions.assertThat;

@RepositoryTest
@Import({
        JdbcConsentRepository.class,
        ConsentRowMapper.class
})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcConsentRepositoryTest {

    private static final long ANNA_ID = 1L;
    private static final long JAN_ID = 2L;
    private static final long CONSULTANT_ID = 6L;
    private static final long CLIENT_ONE_ID = 1L;
    private static final long CLIENT_THREE_ID = 3L;
    private static final long MISSING_ID = 999_999L;
    private static final Instant GIVEN_AT = Instant.parse("2026-12-01T10:00:00Z");
    private static final Instant WITHDRAWN_AT = Instant.parse("2026-12-02T12:00:00Z");

    @Autowired
    private JdbcConsentRepository repository;

    @Test
    void testCreateFindAndWithdraw_givenPhoneConsent_shouldPersistAndWithdrawIdempotently(final SoftAssertions softly) {
        // when
        final var created = repository.create(new NewConsent(
                ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE,
                ANNA_ID, CLIENT_ONE_ID, CONSULTANT_ID, POLICY_VERSION, GIVEN_AT));

        // then
        softly.assertThat(created.id()).isPositive();
        softly.assertThat(created.type()).isEqualTo(ConsentType.CAREGIVER_REPRESENTATION);
        softly.assertThat(created.source()).isEqualTo(ConsentSource.PHONE);
        softly.assertThat(created.accountId()).isEqualTo(ANNA_ID);
        softly.assertThat(created.clientId()).isEqualTo(CLIENT_ONE_ID);
        softly.assertThat(created.recordedBy()).isEqualTo(CONSULTANT_ID);
        softly.assertThat(created.policyVersion()).isEqualTo(POLICY_VERSION);
        softly.assertThat(created.givenAt()).isEqualTo(GIVEN_AT);
        softly.assertThat(created.withdrawnAt()).isNull();

        // when: withdraw once, then retry
        final var firstWithdraw = repository.withdraw(created.id(), WITHDRAWN_AT);
        final var secondWithdraw = repository.withdraw(created.id(), WITHDRAWN_AT.plusSeconds(60));
        final var missingWithdraw = repository.withdraw(MISSING_ID, WITHDRAWN_AT);
        final var reloaded = repository.findForAccount(ANNA_ID, ConsentType.CAREGIVER_REPRESENTATION);

        // then
        softly.assertThat(firstWithdraw).isTrue();
        softly.assertThat(secondWithdraw).isFalse();
        softly.assertThat(missingWithdraw).isFalse();
        softly.assertThat(reloaded).hasSize(1);
        softly.assertThat(reloaded.getFirst().id()).isEqualTo(created.id());
        softly.assertThat(reloaded.getFirst().withdrawnAt()).isEqualTo(WITHDRAWN_AT);
    }

    @Test
    void testFindForAccount_givenSeededAndNewConsents_shouldReturnNewestFirstAndFilterByType(
            final SoftAssertions softly
    ) {
        // given
        final var registrationConsent = repository.create(new NewConsent(
                ConsentType.DATA_PROCESSING, ConsentSource.ACCOUNT_REGISTRATION,
                ANNA_ID, null, null, POLICY_VERSION, GIVEN_AT));
        final var caregiverConsent = repository.create(new NewConsent(
                ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.WEB_FORM,
                ANNA_ID, CLIENT_ONE_ID, null, POLICY_VERSION, GIVEN_AT.plusSeconds(30)));
        repository.create(new NewConsent(
                ConsentType.DATA_PROCESSING, ConsentSource.ACCOUNT_REGISTRATION,
                JAN_ID, null, null, POLICY_VERSION, GIVEN_AT.plusSeconds(60)));

        // when
        final var allAnna = repository.findForAccount(ANNA_ID, null);
        final var annaCaregiver = repository.findForAccount(ANNA_ID, ConsentType.CAREGIVER_REPRESENTATION);
        final var annaDataProcessing = repository.findForAccount(ANNA_ID, ConsentType.DATA_PROCESSING);

        // then
        softly.assertThat(allAnna)
                .extracting(Consent::id)
                .containsExactly(caregiverConsent.id(), registrationConsent.id(), 3L, 2L);
        softly.assertThat(annaCaregiver).containsExactly(caregiverConsent);
        softly.assertThat(annaDataProcessing)
                .extracting(Consent::id)
                .containsExactly(registrationConsent.id(), 3L, 2L);
    }

    @Test
    void testFindAll_givenFiltersAndPagination_shouldFilterAndPageConsents(final SoftAssertions softly) {
        // given
        final var phoneConsent = repository.create(new NewConsent(
                ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE,
                JAN_ID, CLIENT_THREE_ID, CONSULTANT_ID, POLICY_VERSION, GIVEN_AT));

        // when
        final var firstPage = repository.findAll(
                new ConsentFilter(null, null, null, null), new PageRequest(0, 2));
        final var filtered = repository.findAll(
                new ConsentFilter(JAN_ID, CLIENT_THREE_ID, ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE),
                new PageRequest(0, 20));
        final var byAccountOnly = repository.findAll(
                new ConsentFilter(ANNA_ID, null, null, null), new PageRequest(0, 20));

        // then
        softly.assertThat(firstPage.items()).hasSize(2);
        softly.assertThat(firstPage.items().getFirst().id()).isEqualTo(phoneConsent.id());
        softly.assertThat(firstPage.totalElements()).isEqualTo(6L);
        softly.assertThat(filtered.items()).containsExactly(phoneConsent);
        softly.assertThat(filtered.totalElements()).isEqualTo(1L);
        assertThat(byAccountOnly.items()).extracting(Consent::id).containsExactly(3L, 2L);
    }
}
