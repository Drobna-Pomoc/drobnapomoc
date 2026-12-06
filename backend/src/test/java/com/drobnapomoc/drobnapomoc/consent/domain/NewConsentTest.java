package com.drobnapomoc.drobnapomoc.consent.domain;

import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.ACCOUNT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CLIENT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.CONSULTANT_ID;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.GIVEN_AT;
import static com.drobnapomoc.drobnapomoc.consent.ConsentTestData.POLICY_VERSION;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(SoftAssertionsExtension.class)
class NewConsentTest {

    @Test
    void testConstruct_givenValidAccountOrClientOrPhoneConsent_shouldSucceed(final SoftAssertions softly) {
        // when
        final var accountConsent = new NewConsent(
                ConsentType.DATA_PROCESSING, ConsentSource.ACCOUNT_REGISTRATION,
                ACCOUNT_ID, null, null, POLICY_VERSION, GIVEN_AT);
        final var anonymousClientConsent = new NewConsent(
                ConsentType.DATA_PROCESSING, ConsentSource.WEB_FORM,
                null, CLIENT_ID, null, POLICY_VERSION, GIVEN_AT);
        final var phoneConsent = new NewConsent(
                ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE,
                ACCOUNT_ID, CLIENT_ID, CONSULTANT_ID, POLICY_VERSION, GIVEN_AT);

        // then
        softly.assertThat(accountConsent.accountId()).isEqualTo(ACCOUNT_ID);
        softly.assertThat(anonymousClientConsent.clientId()).isEqualTo(CLIENT_ID);
        softly.assertThat(phoneConsent.recordedBy()).isEqualTo(CONSULTANT_ID);
    }

    @Test
    void testConstruct_givenNeitherAccountNorClient_shouldThrowIllegalArgument() {
        assertThatThrownBy(() -> new NewConsent(
                ConsentType.DATA_PROCESSING, ConsentSource.WEB_FORM,
                null, null, null, POLICY_VERSION, GIVEN_AT))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("account or a client");
    }

    @Test
    void testConstruct_givenPhoneSourceWithoutRecordedBy_shouldThrowIllegalArgument() {
        assertThatThrownBy(() -> new NewConsent(
                ConsentType.CAREGIVER_REPRESENTATION, ConsentSource.PHONE,
                ACCOUNT_ID, CLIENT_ID, null, POLICY_VERSION, GIVEN_AT))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("recordedBy");
    }

    @Test
    void testConstruct_givenBlankPolicyVersion_shouldThrowIllegalArgument() {
        assertThatThrownBy(() -> new NewConsent(
                ConsentType.DATA_PROCESSING, ConsentSource.WEB_FORM,
                ACCOUNT_ID, null, null, "   ", GIVEN_AT))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("PolicyVersion");
    }
}
