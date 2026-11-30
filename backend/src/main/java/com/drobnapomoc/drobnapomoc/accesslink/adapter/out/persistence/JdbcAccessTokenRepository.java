package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.accesslink.application.port.out.AccessTokenRepository;
import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.NewAccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcAccessTokenRepository implements AccessTokenRepository {

    private static final String INSERT_SQL = """
            INSERT INTO access_token (token_hash, purpose, request_id, assignment_id, caregiver_link_id, expires_at, created_at)
            VALUES (:tokenHash, CAST(:purpose AS token_purpose), :requestId, :assignmentId, :caregiverLinkId,
                    :expiresAt, :createdAt)
            RETURNING id
            """;

    private static final String SELECT_BY_HASH_SQL = """
            SELECT id, purpose, request_id, assignment_id, caregiver_link_id, expires_at, used_at, revoked_at
            FROM access_token
            WHERE token_hash = :tokenHash
            """;

    private static final String MARK_USED_SQL = """
            UPDATE access_token
            SET used_at = :now
            WHERE id = :id
              AND used_at IS NULL
              AND revoked_at IS NULL
              AND expires_at > :now
            """;

    private static final String REVOKE_FOR_REQUESTS_SQL = """
            UPDATE access_token
            SET revoked_at = :now
            WHERE request_id IN (:requestIds)
              AND purpose <> 'TRACK_REQUEST'
              AND used_at IS NULL
              AND revoked_at IS NULL
            """;

    private static final String REVOKE_FOR_CAREGIVER_LINK_SQL = """
            UPDATE access_token
            SET revoked_at = :now
            WHERE caregiver_link_id = :caregiverLinkId
              AND used_at IS NULL
              AND revoked_at IS NULL
            """;

    private static final String HAS_ACTIVE_SQL = """
            SELECT EXISTS (
                SELECT 1
                FROM access_token
                WHERE request_id = :requestId
                  AND purpose = CAST(:purpose AS token_purpose)
                  AND used_at IS NULL
                  AND revoked_at IS NULL
                  AND expires_at > :now
            )
            """;

    private static final String PARAM_NOW = "now";

    private final JdbcClient jdbcClient;
    private final AccessTokenRowMapper rowMapper;

    @Override
    public long create(final NewAccessToken token) {
        return jdbcClient.sql(INSERT_SQL)
                .param("tokenHash", token.tokenHash())
                .param("purpose", token.purpose().name())
                .param("requestId", token.serviceRequestId(), Types.BIGINT)
                .param("assignmentId", token.assignmentId(), Types.BIGINT)
                .param("caregiverLinkId", token.caregiverLinkId(), Types.BIGINT)
                .param("expiresAt", toOffsetDateTime(token.expiresAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("createdAt", toOffsetDateTime(token.createdAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Long.class)
                .single();
    }

    @Override
    public Optional<AccessToken> findByHash(final String tokenHash) {
        return jdbcClient.sql(SELECT_BY_HASH_SQL)
                .param("tokenHash", tokenHash)
                .query(rowMapper)
                .optional();
    }

    @Override
    public boolean markUsed(final long id, final Instant now) {
        return jdbcClient.sql(MARK_USED_SQL)
                .param("id", id)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update() > 0;
    }

    @Override
    public void revokeForRequests(final List<Long> serviceRequestIds, final Instant now) {
        if (serviceRequestIds.isEmpty()) {
            return;
        }
        jdbcClient.sql(REVOKE_FOR_REQUESTS_SQL)
                .param("requestIds", serviceRequestIds)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
    }

    @Override
    public void revokeForCaregiverLink(final long caregiverLinkId, final Instant now) {
        jdbcClient.sql(REVOKE_FOR_CAREGIVER_LINK_SQL)
                .param("caregiverLinkId", caregiverLinkId)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
    }

    @Override
    public boolean hasActive(final long serviceRequestId, final TokenPurpose purpose, final Instant now) {
        return jdbcClient.sql(HAS_ACTIVE_SQL)
                .param("requestId", serviceRequestId)
                .param("purpose", purpose.name())
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Boolean.class)
                .single();
    }
}
