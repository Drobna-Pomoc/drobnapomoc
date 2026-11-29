package com.drobnapomoc.drobnapomoc.caregiver.domain;

import com.drobnapomoc.drobnapomoc.caregiver.application.command.ConfirmCaregiverLinkCommand;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.LINK_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.SENIOR_ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.caregiverLink;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.client;
import static com.drobnapomoc.drobnapomoc.caregiver.CaregiverTestData.clientLink;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(SoftAssertionsExtension.class)
class CaregiverClientLinkTest {

    @Test
    void testCaregiverLinkPredicates_givenAllStatuses_shouldMatchLifecycleRules(final SoftAssertions softly) {
        final var pending = caregiverLink(CaregiverLinkStatus.PENDING);
        final var active = caregiverLink(CaregiverLinkStatus.ACTIVE);
        final var rejected = caregiverLink(CaregiverLinkStatus.REJECTED);
        final var revoked = caregiverLink(CaregiverLinkStatus.REVOKED);

        softly.assertThat(pending.isPending()).isTrue();
        softly.assertThat(pending.isActive()).isFalse();
        softly.assertThat(pending.canUpdateClient()).isFalse();
        softly.assertThat(pending.canRevoke()).isTrue();

        softly.assertThat(active.isPending()).isFalse();
        softly.assertThat(active.isActive()).isTrue();
        softly.assertThat(active.canUpdateClient()).isTrue();
        softly.assertThat(active.canRevoke()).isTrue();

        softly.assertThat(rejected.canUpdateClient()).isFalse();
        softly.assertThat(rejected.canRevoke()).isFalse();

        softly.assertThat(revoked.canUpdateClient()).isFalse();
        softly.assertThat(revoked.canRevoke()).isFalse();
    }

    @Test
    void testClientLinkPredicates_givenAllStatuses_shouldMatchLifecycleRules(final SoftAssertions softly) {
        final var pending = clientLink(CaregiverLinkStatus.PENDING);
        final var active = clientLink(CaregiverLinkStatus.ACTIVE);
        final var rejected = clientLink(CaregiverLinkStatus.REJECTED);
        final var revoked = clientLink(CaregiverLinkStatus.REVOKED);

        softly.assertThat(pending.canAcceptOrReject()).isTrue();
        softly.assertThat(pending.canRevoke()).isFalse();

        softly.assertThat(active.canAcceptOrReject()).isFalse();
        softly.assertThat(active.canRevoke()).isTrue();

        softly.assertThat(rejected.canAcceptOrReject()).isFalse();
        softly.assertThat(rejected.canRevoke()).isFalse();

        softly.assertThat(revoked.canAcceptOrReject()).isFalse();
        softly.assertThat(revoked.canRevoke()).isFalse();
    }

    @Test
    void testCaregiverClientHasAccount_givenNullAndPresentAccountId_shouldReturnExpectedFlag(final SoftAssertions softly) {
        softly.assertThat(client(null, null).hasAccount()).isFalse();
        softly.assertThat(client(SENIOR_ACCOUNT_ID, null).hasAccount()).isTrue();
    }

    @Test
    void testConfirmCommand_givenPhoneWithoutRecordedBy_shouldThrowIllegalArgumentException() {
        assertThatThrownBy(() -> new ConfirmCaregiverLinkCommand(LINK_ID, ConsentSource.PHONE, null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(new ConfirmCaregiverLinkCommand(LINK_ID, ConsentSource.PHONE, 6L).recordedBy()).isEqualTo(6L);
        assertThat(new ConfirmCaregiverLinkCommand(LINK_ID, ConsentSource.WEB_FORM, null).recordedBy()).isNull();
    }
}
