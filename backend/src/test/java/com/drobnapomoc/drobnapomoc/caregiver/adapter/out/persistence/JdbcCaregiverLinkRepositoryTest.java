package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.RevokedLinkResult;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.NewCaregiverClient;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

@RepositoryTest
@Import({
        JdbcCaregiverLinkRepository.class,
        CaregiverClientLinkRowMapper.class,
        ClientCaregiverLinkRowMapper.class,
        PendingLinkRefRowMapper.class
})
@ExtendWith(SoftAssertionsExtension.class)
class JdbcCaregiverLinkRepositoryTest {

    private static final long CAREGIVER_ONE_ID = 2L;
    private static final long CAREGIVER_TWO_ID = 3L;
    private static final long SENIOR_ACCOUNT_ID = 1L;
    private static final String SENIOR_ACCOUNT_PHONE = "+48600000001";
    private static final String UNREGISTERED_SENIOR_PHONE = "+48600999888";
    private static final long STRANGER_ID = 4L;
    private static final long SEEDED_CONSENT_ID = 1L;
    private static final long SECOND_CONSENT_ID = 2L;
    private static final Instant CREATED_AT = Instant.parse("2026-11-29T18:00:00Z");
    private static final Instant DECIDED_AT = Instant.parse("2026-11-29T18:10:00Z");
    private static final Instant REVOKED_AT = Instant.parse("2026-11-30T10:00:00Z");

    @Autowired
    private JdbcCaregiverLinkRepository repository;

    @Test
    void testCreatePendingAndActivate_givenRegisteredSenior_shouldAttachAccountAndAllowUpdateAndRevoke(
            final SoftAssertions softly
    ) {
        // when
        final var pending = repository.createPending(
                CAREGIVER_ONE_ID, newClient(SENIOR_ACCOUNT_PHONE), CREATED_AT);

        // then
        softly.assertThat(pending.status()).isEqualTo(CaregiverLinkStatus.PENDING);
        softly.assertThat(pending.client().hasAccount()).isFalse();
        softly.assertThat(repository.hasLiveLinkByCaregiverAndPhone(CAREGIVER_ONE_ID, SENIOR_ACCOUNT_PHONE)).isTrue();
        softly.assertThat(repository.canUseClientForRequest(CAREGIVER_ONE_ID, pending.clientId())).isFalse();
        softly.assertThat(repository.findByCaregiver(CAREGIVER_ONE_ID, CaregiverLinkStatus.PENDING))
                .extracting(CaregiverClientLink::id).containsExactly(pending.id());
        softly.assertThat(repository.findForClientAccount(SENIOR_ACCOUNT_ID, SENIOR_ACCOUNT_PHONE, CaregiverLinkStatus.PENDING))
                .extracting(ClientCaregiverLink::id).containsExactly(pending.id());
        softly.assertThat(repository.updateActiveClient(
                pending.id(), CAREGIVER_ONE_ID, "Janina", "Zmieniona", "ul. Nowa", "1", null, "20-002", 2L))
                .isFalse();

        // when: senior accepts
        final var effectiveClientId = repository.prepareClientForActivation(pending.id(), SENIOR_ACCOUNT_ID);
        final var activated = repository.activate(pending.id(), SEEDED_CONSENT_ID, DECIDED_AT);
        final var active = repository.findByIdAndCaregiver(pending.id(), CAREGIVER_ONE_ID).orElseThrow();

        // then
        softly.assertThat(effectiveClientId).contains(pending.clientId());
        softly.assertThat(activated).isTrue();
        softly.assertThat(active.status()).isEqualTo(CaregiverLinkStatus.ACTIVE);
        softly.assertThat(active.decidedAt()).isEqualTo(DECIDED_AT);
        softly.assertThat(active.client().accountId()).isEqualTo(SENIOR_ACCOUNT_ID);
        softly.assertThat(repository.canUseClientForRequest(CAREGIVER_ONE_ID, active.clientId())).isTrue();
        softly.assertThat(repository.canUseClientForRequest(SENIOR_ACCOUNT_ID, active.clientId())).isTrue();
        softly.assertThat(repository.canUseClientForRequest(STRANGER_ID, active.clientId())).isFalse();
        softly.assertThat(repository.findClientViewByIdForAccount(active.id(), SENIOR_ACCOUNT_ID, SENIOR_ACCOUNT_PHONE))
                .isPresent();

        // when: caregiver updates active client address
        final var updated = repository.updateActiveClient(
                active.id(), CAREGIVER_ONE_ID, "Janina", "Zmieniona", "ul. Nowa", "9", "4", "20-002", 2L);
        final var afterUpdate = repository.findById(active.id()).orElseThrow();

        // then
        softly.assertThat(updated).isTrue();
        softly.assertThat(afterUpdate.client().lastName()).isEqualTo("Zmieniona");
        softly.assertThat(afterUpdate.client().street()).isEqualTo("ul. Nowa");
        softly.assertThat(afterUpdate.client().apartmentNumber()).isEqualTo("4");
        softly.assertThat(afterUpdate.client().districtId()).isEqualTo(2L);

        // when: senior revokes active link
        final var revoked = repository.revokeActiveByClientAccount(active.id(), SENIOR_ACCOUNT_ID, REVOKED_AT);
        final var afterRevoke = repository.findClientViewById(active.id()).orElseThrow();

        // then
        softly.assertThat(revoked).isEqualTo(new RevokedLinkResult(true, SEEDED_CONSENT_ID));
        softly.assertThat(afterRevoke.status()).isEqualTo(CaregiverLinkStatus.REVOKED);
        softly.assertThat(afterRevoke.revokedAt()).isEqualTo(REVOKED_AT);
        softly.assertThat(repository.hasLiveLinkByCaregiverAndPhone(CAREGIVER_ONE_ID, SENIOR_ACCOUNT_PHONE)).isFalse();
        softly.assertThat(repository.canUseClientForRequest(CAREGIVER_ONE_ID, active.clientId())).isFalse();
        softly.assertThat(repository.canUseClientForRequest(SENIOR_ACCOUNT_ID, active.clientId())).isTrue();
    }

    @Test
    void testPrepareAndActivate_givenSecondCaregiverForSameSeniorAccount_shouldMergeIntoExistingClientRow(
            final SoftAssertions softly
    ) {
        // given
        final var first = repository.createPending(CAREGIVER_ONE_ID, newClient(SENIOR_ACCOUNT_PHONE), CREATED_AT);
        repository.prepareClientForActivation(first.id(), SENIOR_ACCOUNT_ID);
        repository.activate(first.id(), SEEDED_CONSENT_ID, DECIDED_AT);

        final var second = repository.createPending(
                CAREGIVER_TWO_ID, newClient(SENIOR_ACCOUNT_PHONE), CREATED_AT.plusSeconds(60));

        // when
        final var mergedClientId = repository.prepareClientForActivation(second.id(), SENIOR_ACCOUNT_ID);
        final var activatedSecond = repository.activate(second.id(), SECOND_CONSENT_ID, DECIDED_AT.plusSeconds(60));
        final var reloadedSecond = repository.findById(second.id()).orElseThrow();

        // then
        softly.assertThat(mergedClientId).contains(first.clientId());
        softly.assertThat(activatedSecond).isTrue();
        softly.assertThat(reloadedSecond.status()).isEqualTo(CaregiverLinkStatus.ACTIVE);
        softly.assertThat(reloadedSecond.clientId()).isEqualTo(first.clientId());
        softly.assertThat(reloadedSecond.client().accountId()).isEqualTo(SENIOR_ACCOUNT_ID);
        softly.assertThat(repository.findForClientAccount(SENIOR_ACCOUNT_ID, SENIOR_ACCOUNT_PHONE, null))
                .extracting(ClientCaregiverLink::id)
                .containsExactly(second.id(), first.id());
        softly.assertThat(repository.canUseClientForRequest(CAREGIVER_TWO_ID, first.clientId())).isTrue();
    }

    @Test
    void testPrepareAndActivate_givenSeniorWithoutAccount_shouldActivateKeepingNullAccountId(final SoftAssertions softly) {
        // given
        final var pending = repository.createPending(CAREGIVER_ONE_ID, newClient(UNREGISTERED_SENIOR_PHONE), CREATED_AT);

        // when
        final var prepared = repository.prepareClientForActivation(pending.id(), null);
        final var activated = repository.activate(pending.id(), SEEDED_CONSENT_ID, DECIDED_AT);
        final var active = repository.findById(pending.id()).orElseThrow();

        // then
        softly.assertThat(prepared).contains(pending.clientId());
        softly.assertThat(activated).isTrue();
        softly.assertThat(active.status()).isEqualTo(CaregiverLinkStatus.ACTIVE);
        softly.assertThat(active.client().hasAccount()).isFalse();
        softly.assertThat(repository.canUseClientForRequest(CAREGIVER_ONE_ID, active.clientId())).isTrue();
        softly.assertThat(repository.prepareClientForActivation(pending.id(), null)).isEmpty();
        softly.assertThat(repository.activate(pending.id(), SEEDED_CONSENT_ID, DECIDED_AT)).isFalse();
    }

    @Test
    void testRejectAndCaregiverRevoke_givenPendingAndActiveLinks_shouldAllowReInviteAfterwards(final SoftAssertions softly) {
        // given
        final var first = repository.createPending(CAREGIVER_ONE_ID, newClient(UNREGISTERED_SENIOR_PHONE), CREATED_AT);

        // when: rejected
        final var rejected = repository.rejectPending(first.id(), DECIDED_AT);
        final var second = repository.createPending(
                CAREGIVER_ONE_ID, newClient(UNREGISTERED_SENIOR_PHONE), CREATED_AT.plusSeconds(30));
        final var revokedPending = repository.revokeByCaregiver(second.id(), CAREGIVER_ONE_ID, REVOKED_AT);
        final var revokedAgain = repository.revokeByCaregiver(second.id(), CAREGIVER_ONE_ID, REVOKED_AT);

        // then
        softly.assertThat(rejected).isTrue();
        softly.assertThat(repository.findById(first.id())).hasValueSatisfying(link -> {
            softly.assertThat(link.status()).isEqualTo(CaregiverLinkStatus.REJECTED);
            softly.assertThat(link.decidedAt()).isEqualTo(DECIDED_AT);
        });
        softly.assertThat(revokedPending).isEqualTo(new RevokedLinkResult(true, null));
        softly.assertThat(revokedAgain).isEqualTo(RevokedLinkResult.notApplied());
        softly.assertThat(repository.findByCaregiver(CAREGIVER_ONE_ID, null))
                .extracting(CaregiverClientLink::id)
                .containsExactly(second.id(), first.id());
        assertThat(repository.hasLiveLinkByCaregiverAndPhone(CAREGIVER_ONE_ID, UNREGISTERED_SENIOR_PHONE)).isFalse();
    }

    private static NewCaregiverClient newClient(final String phone) {
        return new NewCaregiverClient(
                "Anna", "Kowalska", phone, "ul. Lipowa", "12A", "5", "20-001", 1L);
    }
}
