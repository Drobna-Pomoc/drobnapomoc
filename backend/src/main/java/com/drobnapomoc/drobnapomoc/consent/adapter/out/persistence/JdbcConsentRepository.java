package com.drobnapomoc.drobnapomoc.consent.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.consent.application.port.out.ConsentRepository;
import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentFilter;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import com.drobnapomoc.drobnapomoc.consent.domain.NewConsent;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import com.drobnapomoc.drobnapomoc.shared.persistence.OffsetPagination;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcConsentRepository implements ConsentRepository {

    private static final String SELECT_CONSENT = """
            SELECT cs.id, cs.type, cs.source, cs.account_id, cs.client_id, cs.recorded_by,
                   cs.policy_version, cs.given_at, cs.withdrawn_at
            FROM consent cs
            """;

    private static final String ACCOUNT_SCOPE = """
            (cs.account_id = :accountId
             OR EXISTS (SELECT 1 FROM client c WHERE c.id = cs.client_id AND c.account_id = :accountId))""";

    private static final String NEWEST_FIRST = "ORDER BY cs.given_at DESC, cs.id DESC";

    private static final String INSERT_SQL = """
            INSERT INTO consent (type, source, account_id, client_id, recorded_by, policy_version, given_at)
            VALUES (CAST(:type AS consent_type), CAST(:source AS consent_source), :accountId, :clientId,
                    :recordedBy, :policyVersion, :givenAt)
            RETURNING id, type, source, account_id, client_id, recorded_by, policy_version, given_at, withdrawn_at
            """;

    private static final String WITHDRAW_SQL = """
            UPDATE consent
            SET withdrawn_at = :withdrawnAt
            WHERE id = :id
              AND withdrawn_at IS NULL
            """;

    private static final String SELECT_FOR_ACCOUNT_SQL =
            SELECT_CONSENT + "WHERE " + ACCOUNT_SCOPE + " " + NEWEST_FIRST;

    private static final String SELECT_FOR_ACCOUNT_AND_TYPE_SQL =
            SELECT_CONSENT + "WHERE " + ACCOUNT_SCOPE + " AND cs.type = CAST(:type AS consent_type) " + NEWEST_FIRST;

    private static final String PARAM_ACCOUNT_ID = "accountId";
    private static final String PARAM_CLIENT_ID = "clientId";
    private static final String PARAM_TYPE = "type";
    private static final String PARAM_SOURCE = "source";

    private final JdbcClient jdbcClient;
    private final ConsentRowMapper rowMapper;

    @Override
    public Consent create(final NewConsent consent) {
        return jdbcClient.sql(INSERT_SQL)
                .param(PARAM_TYPE, consent.type().name())
                .param(PARAM_SOURCE, consent.source().name())
                .param(PARAM_ACCOUNT_ID, consent.accountId(), Types.BIGINT)
                .param(PARAM_CLIENT_ID, consent.clientId(), Types.BIGINT)
                .param("recordedBy", consent.recordedBy(), Types.BIGINT)
                .param("policyVersion", consent.policyVersion())
                .param("givenAt", toOffsetDateTime(consent.givenAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(rowMapper)
                .single();
    }

    @Override
    public boolean withdraw(final long consentId, final Instant withdrawnAt) {
        return jdbcClient.sql(WITHDRAW_SQL)
                .param("id", consentId)
                .param("withdrawnAt", toOffsetDateTime(withdrawnAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update() > 0;
    }

    @Override
    public List<Consent> findForAccount(final long accountId, final @Nullable ConsentType type) {
        if (type == null) {
            return jdbcClient.sql(SELECT_FOR_ACCOUNT_SQL)
                    .param(PARAM_ACCOUNT_ID, accountId)
                    .query(rowMapper)
                    .list();
        }
        return jdbcClient.sql(SELECT_FOR_ACCOUNT_AND_TYPE_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_TYPE, type.name())
                .query(rowMapper)
                .list();
    }

    @Override
    public Page<Consent> findAll(final ConsentFilter filter, final PageRequest page) {
        final var conditions = new ArrayList<String>();
        final var params = new MapSqlParameterSource();
        if (filter.accountId() != null) {
            conditions.add("cs.account_id = :" + PARAM_ACCOUNT_ID);
            params.addValue(PARAM_ACCOUNT_ID, filter.accountId());
        }
        if (filter.clientId() != null) {
            conditions.add("cs.client_id = :" + PARAM_CLIENT_ID);
            params.addValue(PARAM_CLIENT_ID, filter.clientId());
        }
        if (filter.type() != null) {
            conditions.add("cs.type = CAST(:" + PARAM_TYPE + " AS consent_type)");
            params.addValue(PARAM_TYPE, filter.type().name());
        }
        if (filter.source() != null) {
            conditions.add("cs.source = CAST(:" + PARAM_SOURCE + " AS consent_source)");
            params.addValue(PARAM_SOURCE, filter.source().name());
        }
        final var filteredSelect = SELECT_CONSENT + OffsetPagination.where(conditions);
        return OffsetPagination.fetch(jdbcClient, filteredSelect, NEWEST_FIRST, params, rowMapper, page);
    }
}
