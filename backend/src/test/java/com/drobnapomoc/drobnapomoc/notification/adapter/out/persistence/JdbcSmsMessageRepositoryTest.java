package com.drobnapomoc.drobnapomoc.notification.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.RepositoryTest;
import com.drobnapomoc.drobnapomoc.notification.domain.NewSmsMessage;
import com.drobnapomoc.drobnapomoc.notification.domain.QueuedSms;
import com.drobnapomoc.drobnapomoc.notification.domain.SmsKind;
import org.assertj.core.api.SoftAssertions;
import org.assertj.core.api.junit.jupiter.SoftAssertionsExtension;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.time.OffsetDateTime;

@RepositoryTest
@Import(JdbcSmsMessageRepository.class)
@ExtendWith(SoftAssertionsExtension.class)
class JdbcSmsMessageRepositoryTest {

    private static final long REQUEST_ID = 2L;
    private static final String PHONE = "+48600000001";
    private static final String BODY = "DrobnaPomoc: test";
    private static final Instant NOW = Instant.parse("2026-12-01T12:00:00Z");

    @Autowired
    private JdbcSmsMessageRepository repository;

    @Autowired
    private JdbcClient jdbcClient;

    @Test
    void testFindQueued_givenStoredMessage_shouldReturnItUntilSent(final SoftAssertions softly) {
        // given
        final var id = repository.create(NewSmsMessage.forRequest(SmsKind.OFFERS_LINK, PHONE, BODY, REQUEST_ID));

        // when
        final var queued = repository.findQueued(id);
        repository.markSent(id, "log-1", NOW);

        // then
        softly.assertThat(queued).contains(new QueuedSms(id, PHONE, BODY));
        softly.assertThat(repository.findQueued(id)).isEmpty();
        softly.assertThat(column(id, "status", String.class)).isEqualTo("SENT");
        softly.assertThat(column(id, "provider_message_id", String.class)).isEqualTo("log-1");
        softly.assertThat(column(id, "attempts", Integer.class)).isEqualTo(1);
        softly.assertThat(column(id, "sent_at", OffsetDateTime.class).toInstant()).isEqualTo(NOW);
    }

    @Test
    void testMarkFailed_givenQueuedMessage_shouldStoreErrorAndAttempt(final SoftAssertions softly) {
        // given
        final var id = repository.create(NewSmsMessage.forRequest(SmsKind.VISIT_CODE, PHONE, BODY, REQUEST_ID));

        // when
        repository.markFailed(id, "Gateway down");

        // then
        softly.assertThat(column(id, "status", String.class)).isEqualTo("FAILED");
        softly.assertThat(column(id, "last_error", String.class)).isEqualTo("Gateway down");
        softly.assertThat(column(id, "attempts", Integer.class)).isEqualTo(1);
        softly.assertThat(repository.findQueued(id)).isEmpty();
    }

    private <T> T column(final long id, final String column, final Class<T> type) {
        return jdbcClient.sql("SELECT " + column + " FROM sms_message WHERE id = :id")
                .param("id", id)
                .query(type)
                .single();
    }
}
