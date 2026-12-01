package com.drobnapomoc.drobnapomoc.notification.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.notification.application.port.out.SmsMessageRepository;
import com.drobnapomoc.drobnapomoc.notification.domain.NewSmsMessage;
import com.drobnapomoc.drobnapomoc.notification.domain.QueuedSms;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.time.Instant;
import java.util.Optional;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcSmsMessageRepository implements SmsMessageRepository {

    private static final String INSERT_SQL = """
            INSERT INTO sms_message (kind, phone, body, request_id, caregiver_link_id)
            VALUES (CAST(:kind AS sms_kind), :phone, :body, :requestId, :caregiverLinkId)
            RETURNING id
            """;

    private static final String SELECT_QUEUED_SQL = """
            SELECT id, phone, body
            FROM sms_message
            WHERE id = :id
              AND status = 'QUEUED'
            """;

    private static final String MARK_SENT_SQL = """
            UPDATE sms_message
            SET status = 'SENT',
                provider_message_id = :providerMessageId,
                sent_at = :sentAt,
                attempts = attempts + 1,
                next_attempt_at = NULL
            WHERE id = :id
              AND status = 'QUEUED'
            """;

    private static final String MARK_FAILED_SQL = """
            UPDATE sms_message
            SET status = 'FAILED',
                last_error = :error,
                attempts = attempts + 1,
                next_attempt_at = NULL
            WHERE id = :id
              AND status = 'QUEUED'
            """;

    private static final String PARAM_ID = "id";

    private final JdbcClient jdbcClient;

    @Override
    public long create(final NewSmsMessage message) {
        return jdbcClient.sql(INSERT_SQL)
                .param("kind", message.kind().name())
                .param("phone", message.phone())
                .param("body", message.body())
                .param("requestId", message.serviceRequestId(), Types.BIGINT)
                .param("caregiverLinkId", message.caregiverLinkId(), Types.BIGINT)
                .query(Long.class)
                .single();
    }

    @Override
    public Optional<QueuedSms> findQueued(final long id) {
        return jdbcClient.sql(SELECT_QUEUED_SQL)
                .param(PARAM_ID, id)
                .query((rs, rowNum) -> new QueuedSms(
                        rs.getLong(SmsMessageColumn.ID.getColumn()),
                        rs.getString(SmsMessageColumn.PHONE.getColumn()),
                        rs.getString(SmsMessageColumn.BODY.getColumn())
                ))
                .optional();
    }

    @Override
    public void markSent(final long id, final String providerMessageId, final Instant sentAt) {
        jdbcClient.sql(MARK_SENT_SQL)
                .param(PARAM_ID, id)
                .param("providerMessageId", providerMessageId)
                .param("sentAt", toOffsetDateTime(sentAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
    }

    @Override
    public void markFailed(final long id, final String error) {
        jdbcClient.sql(MARK_FAILED_SQL)
                .param(PARAM_ID, id)
                .param("error", error)
                .update();
    }
}
