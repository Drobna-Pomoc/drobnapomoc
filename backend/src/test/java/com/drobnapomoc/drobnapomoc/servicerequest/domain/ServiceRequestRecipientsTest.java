package com.drobnapomoc.drobnapomoc.servicerequest.domain;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class ServiceRequestRecipientsTest {

    private static final String CLIENT_PHONE = "+48600123456";
    private static final String CREATOR_PHONE = "+48600000001";
    private static final Instant EXPIRES_AT = Instant.parse("2026-12-05T10:00:00Z");

    @Test
    void testNotifyPhone_givenCaregiver_shouldReturnCreatorPhone() {
        // given
        final var recipients = new ServiceRequestRecipients(
                2L, NotifyTarget.CAREGIVER, CLIENT_PHONE, CREATOR_PHONE, EXPIRES_AT);

        // when & then
        assertThat(recipients.notifyPhone()).isEqualTo(CREATOR_PHONE);
    }

    @Test
    void testNotifyPhone_givenClient_shouldReturnClientPhone() {
        // given
        final var recipients = new ServiceRequestRecipients(
                1L, NotifyTarget.CLIENT, CLIENT_PHONE, CREATOR_PHONE, EXPIRES_AT);

        // when & then
        assertThat(recipients.notifyPhone()).isEqualTo(CLIENT_PHONE);
    }

    @Test
    void testNotifyPhone_givenCaregiverWithoutCreator_shouldReturnClientPhone() {
        // given
        final var recipients = new ServiceRequestRecipients(4L, NotifyTarget.CAREGIVER, CLIENT_PHONE, null, EXPIRES_AT);

        // when & then
        assertThat(recipients.notifyPhone()).isEqualTo(CLIENT_PHONE);
    }
}
