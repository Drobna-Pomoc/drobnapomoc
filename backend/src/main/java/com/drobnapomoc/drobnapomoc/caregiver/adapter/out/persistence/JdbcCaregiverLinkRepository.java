package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.caregiver.application.port.out.CaregiverLinkRepository;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.caregiver.domain.NewCaregiverClient;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcCaregiverLinkRepository implements CaregiverLinkRepository {

    private static final String SELECT_CAREGIVER_VIEW = """
            SELECT cc.id, cc.client_id, cc.status, cc.created_at, cc.decided_at, cc.revoked_at,
                   c.account_id, c.first_name, c.last_name, c.phone, c.street, c.house_number,
                   c.apartment_number, c.postal_code, c.district_id
            FROM client_caregiver cc
            JOIN client c ON c.id = cc.client_id
            """;

    private static final String SELECT_CLIENT_VIEW = """
            SELECT cc.id, cc.client_id, cc.caregiver_id, cc.status, cc.created_at, cc.decided_at, cc.revoked_at,
                   a.first_name AS caregiver_first_name, a.last_name AS caregiver_last_name,
                   a.phone AS caregiver_phone
            FROM client_caregiver cc
            JOIN client c ON c.id = cc.client_id
            JOIN account a ON a.id = cc.caregiver_id
            """;

    private static final String CLIENT_ACCOUNT_SCOPE =
            "(c.account_id = :accountId OR (cc.status = 'PENDING' AND c.account_id IS NULL AND c.phone = :accountPhone))";

    private static final String NEWEST_FIRST = " ORDER BY cc.created_at DESC, cc.id DESC";

    private static final String EXISTS_LIVE_BY_CAREGIVER_AND_PHONE_SQL = """
            SELECT EXISTS (
                SELECT 1
                FROM client_caregiver cc
                JOIN client c ON c.id = cc.client_id
                WHERE cc.caregiver_id = :caregiverId
                  AND c.phone = :phone
                  AND cc.status IN ('PENDING', 'ACTIVE')
            )
            """;

    private static final String INSERT_CLIENT_SQL = """
            INSERT INTO client (first_name, last_name, phone, street, house_number, apartment_number, postal_code, district_id)
            VALUES (:firstName, :lastName, :phone, :street, :houseNumber, :apartmentNumber, :postalCode, :districtId)
            RETURNING id
            """;

    private static final String INSERT_LINK_SQL = """
            INSERT INTO client_caregiver (client_id, caregiver_id, status, created_at)
            VALUES (:clientId, :caregiverId, 'PENDING', :createdAt)
            RETURNING id
            """;

    private static final String SELECT_BY_ID_SQL = SELECT_CAREGIVER_VIEW + "WHERE cc.id = :id";
    private static final String SELECT_BY_ID_AND_CAREGIVER_SQL =
            SELECT_CAREGIVER_VIEW + "WHERE cc.id = :id AND cc.caregiver_id = :caregiverId";
    private static final String SELECT_BY_CAREGIVER_SQL =
            SELECT_CAREGIVER_VIEW + "WHERE cc.caregiver_id = :caregiverId" + NEWEST_FIRST;
    private static final String SELECT_BY_CAREGIVER_AND_STATUS_SQL =
            SELECT_CAREGIVER_VIEW + "WHERE cc.caregiver_id = :caregiverId AND cc.status = CAST(:status AS caregiver_link_status)"
                    + NEWEST_FIRST;

    private static final String SELECT_CLIENT_VIEW_BY_ID_SQL = SELECT_CLIENT_VIEW + "WHERE cc.id = :id";
    private static final String SELECT_CLIENT_VIEW_BY_ID_AND_ACCOUNT_SQL =
            SELECT_CLIENT_VIEW + "WHERE cc.id = :id AND " + CLIENT_ACCOUNT_SCOPE;
    private static final String SELECT_CLIENT_VIEW_BY_ACCOUNT_SQL =
            SELECT_CLIENT_VIEW + "WHERE " + CLIENT_ACCOUNT_SCOPE + NEWEST_FIRST;
    private static final String SELECT_CLIENT_VIEW_BY_ACCOUNT_AND_STATUS_SQL =
            SELECT_CLIENT_VIEW + "WHERE " + CLIENT_ACCOUNT_SCOPE
                    + " AND cc.status = CAST(:status AS caregiver_link_status)" + NEWEST_FIRST;

    private static final String UPDATE_ACTIVE_CLIENT_SQL = """
            UPDATE client c
            SET first_name = :firstName,
                last_name = :lastName,
                street = :street,
                house_number = :houseNumber,
                apartment_number = :apartmentNumber,
                postal_code = :postalCode,
                district_id = :districtId
            FROM client_caregiver cc
            WHERE cc.id = :id
              AND cc.caregiver_id = :caregiverId
              AND cc.status = 'ACTIVE'
              AND c.id = cc.client_id
            """;

    private static final String SELECT_PENDING_LINK_REF_SQL = """
            SELECT client_id, caregiver_id
            FROM client_caregiver
            WHERE id = :id
              AND status = 'PENDING'
            """;

    private static final String SELECT_CLIENT_ID_BY_ACCOUNT_SQL =
            "SELECT id FROM client WHERE account_id = :accountId";

    private static final String EXISTS_OTHER_LIVE_LINK_SQL = """
            SELECT EXISTS (
                SELECT 1
                FROM client_caregiver
                WHERE client_id = :clientId
                  AND caregiver_id = :caregiverId
                  AND id <> :id
                  AND status IN ('PENDING', 'ACTIVE')
            )
            """;

    private static final String ATTACH_CLIENT_ACCOUNT_SQL = """
            UPDATE client
            SET account_id = :accountId
            WHERE id = :clientId
              AND account_id IS NULL
            """;

    private static final String REASSIGN_PENDING_LINK_CLIENT_SQL = """
            UPDATE client_caregiver
            SET client_id = :clientId
            WHERE id = :id
              AND status = 'PENDING'
            """;

    private static final String DELETE_ORPHAN_CLIENT_SQL = """
            DELETE FROM client c
            WHERE c.id = :clientId
              AND c.account_id IS NULL
              AND NOT EXISTS (SELECT 1 FROM client_caregiver cc WHERE cc.client_id = c.id)
              AND NOT EXISTS (SELECT 1 FROM service_request r WHERE r.client_id = c.id)
              AND NOT EXISTS (SELECT 1 FROM consent cs WHERE cs.client_id = c.id)
            """;

    private static final String INSERT_CONSENT_SQL = """
            INSERT INTO consent (type, source, account_id, client_id, recorded_by, policy_version, given_at)
            VALUES ('CAREGIVER_REPRESENTATION', CAST(:source AS consent_source), :accountId, :clientId, :recordedBy,
                    :policyVersion, :givenAt)
            RETURNING id
            """;

    private static final String ACTIVATE_LINK_SQL = """
            UPDATE client_caregiver
            SET status = 'ACTIVE',
                consent_id = :consentId,
                decided_at = :decidedAt
            WHERE id = :id
              AND status = 'PENDING'
            """;

    private static final String REJECT_PENDING_SQL = """
            UPDATE client_caregiver
            SET status = 'REJECTED',
                decided_at = :decidedAt
            WHERE id = :id
              AND status = 'PENDING'
            """;

    private static final String REVOKE_BY_CAREGIVER_SQL = """
            UPDATE client_caregiver
            SET status = 'REVOKED',
                revoked_at = :now
            WHERE id = :id
              AND caregiver_id = :caregiverId
              AND status IN ('PENDING', 'ACTIVE')
            """;

    private static final String REVOKE_ACTIVE_BY_CLIENT_SQL = """
            UPDATE client_caregiver cc
            SET status = 'REVOKED',
                revoked_at = :now
            FROM client c
            WHERE cc.id = :id
              AND c.id = cc.client_id
              AND c.account_id = :accountId
              AND cc.status = 'ACTIVE'
            """;

    private static final String WITHDRAW_LINK_CONSENT_SQL = """
            UPDATE consent cs
            SET withdrawn_at = :now
            FROM client_caregiver cc
            WHERE cc.id = :id
              AND cs.id = cc.consent_id
              AND cs.withdrawn_at IS NULL
            """;

    private static final String CAN_USE_CLIENT_FOR_REQUEST_SQL = """
            SELECT EXISTS (
                SELECT 1
                FROM client c
                WHERE c.id = :clientId
                  AND (
                      c.account_id = :accountId
                      OR EXISTS (
                          SELECT 1
                          FROM client_caregiver cc
                          WHERE cc.client_id = c.id
                            AND cc.caregiver_id = :accountId
                            AND cc.status = 'ACTIVE'
                      )
                  )
            )
            """;

    private static final String PARAM_ID = "id";
    private static final String PARAM_CLIENT_ID = "clientId";
    private static final String PARAM_CAREGIVER_ID = "caregiverId";
    private static final String PARAM_ACCOUNT_ID = "accountId";
    private static final String PARAM_ACCOUNT_PHONE = "accountPhone";
    private static final String PARAM_STATUS = "status";
    private static final String PARAM_NOW = "now";

    private final JdbcClient jdbcClient;
    private final CaregiverClientLinkRowMapper caregiverRowMapper;
    private final ClientCaregiverLinkRowMapper clientRowMapper;
    private final PendingLinkRefRowMapper pendingLinkRefRowMapper;

    @Override
    public boolean hasLiveLinkByCaregiverAndPhone(final long caregiverId, final String normalizedPhone) {
        return jdbcClient.sql(EXISTS_LIVE_BY_CAREGIVER_AND_PHONE_SQL)
                .param(PARAM_CAREGIVER_ID, caregiverId)
                .param("phone", normalizedPhone)
                .query(Boolean.class)
                .single();
    }

    @Override
    public CaregiverClientLink createPending(
            final long caregiverId,
            final NewCaregiverClient client,
            final Instant now
    ) {
        final var clientId = jdbcClient.sql(INSERT_CLIENT_SQL)
                .param("firstName", client.firstName())
                .param("lastName", client.lastName())
                .param("phone", client.phone())
                .param("street", client.street())
                .param("houseNumber", client.houseNumber())
                .param("apartmentNumber", client.apartmentNumber(), Types.VARCHAR)
                .param("postalCode", client.postalCode())
                .param("districtId", client.districtId())
                .query(Long.class)
                .single();

        final var linkId = jdbcClient.sql(INSERT_LINK_SQL)
                .param(PARAM_CLIENT_ID, clientId)
                .param(PARAM_CAREGIVER_ID, caregiverId)
                .param("createdAt", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Long.class)
                .single();

        return findById(linkId)
                .orElseThrow(() -> new IllegalStateException("Stored caregiver link not found: " + linkId));
    }

    @Override
    public Optional<CaregiverClientLink> findById(final long linkId) {
        return jdbcClient.sql(SELECT_BY_ID_SQL)
                .param(PARAM_ID, linkId)
                .query(caregiverRowMapper)
                .optional();
    }

    @Override
    public Optional<CaregiverClientLink> findByIdAndCaregiver(final long linkId, final long caregiverId) {
        return jdbcClient.sql(SELECT_BY_ID_AND_CAREGIVER_SQL)
                .param(PARAM_ID, linkId)
                .param(PARAM_CAREGIVER_ID, caregiverId)
                .query(caregiverRowMapper)
                .optional();
    }

    @Override
    public List<CaregiverClientLink> findByCaregiver(final long caregiverId, final @Nullable CaregiverLinkStatus status) {
        if (status == null) {
            return jdbcClient.sql(SELECT_BY_CAREGIVER_SQL)
                    .param(PARAM_CAREGIVER_ID, caregiverId)
                    .query(caregiverRowMapper)
                    .list();
        }
        return jdbcClient.sql(SELECT_BY_CAREGIVER_AND_STATUS_SQL)
                .param(PARAM_CAREGIVER_ID, caregiverId)
                .param(PARAM_STATUS, status.name())
                .query(caregiverRowMapper)
                .list();
    }

    @Override
    public Optional<ClientCaregiverLink> findClientViewById(final long linkId) {
        return jdbcClient.sql(SELECT_CLIENT_VIEW_BY_ID_SQL)
                .param(PARAM_ID, linkId)
                .query(clientRowMapper)
                .optional();
    }

    @Override
    public Optional<ClientCaregiverLink> findClientViewByIdForAccount(
            final long linkId,
            final long accountId,
            final String accountPhone
    ) {
        return jdbcClient.sql(SELECT_CLIENT_VIEW_BY_ID_AND_ACCOUNT_SQL)
                .param(PARAM_ID, linkId)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_ACCOUNT_PHONE, accountPhone)
                .query(clientRowMapper)
                .optional();
    }

    @Override
    public List<ClientCaregiverLink> findForClientAccount(
            final long accountId,
            final String accountPhone,
            final @Nullable CaregiverLinkStatus status
    ) {
        if (status == null) {
            return jdbcClient.sql(SELECT_CLIENT_VIEW_BY_ACCOUNT_SQL)
                    .param(PARAM_ACCOUNT_ID, accountId)
                    .param(PARAM_ACCOUNT_PHONE, accountPhone)
                    .query(clientRowMapper)
                    .list();
        }
        return jdbcClient.sql(SELECT_CLIENT_VIEW_BY_ACCOUNT_AND_STATUS_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_ACCOUNT_PHONE, accountPhone)
                .param(PARAM_STATUS, status.name())
                .query(clientRowMapper)
                .list();
    }

    @Override
    public boolean updateActiveClient(
            final long linkId,
            final long caregiverId,
            final String firstName,
            final String lastName,
            final String street,
            final String houseNumber,
            final @Nullable String apartmentNumber,
            final String postalCode,
            final long districtId
    ) {
        return jdbcClient.sql(UPDATE_ACTIVE_CLIENT_SQL)
                .param(PARAM_ID, linkId)
                .param(PARAM_CAREGIVER_ID, caregiverId)
                .param("firstName", firstName)
                .param("lastName", lastName)
                .param("street", street)
                .param("houseNumber", houseNumber)
                .param("apartmentNumber", apartmentNumber, Types.VARCHAR)
                .param("postalCode", postalCode)
                .param("districtId", districtId)
                .update() > 0;
    }

    @Override
    public boolean activateWithConsent(
            final long linkId,
            final @Nullable Long seniorAccountId,
            final ConsentSource source,
            final @Nullable Long recordedBy,
            final String policyVersion,
            final Instant now
    ) {
        final var pending = jdbcClient.sql(SELECT_PENDING_LINK_REF_SQL)
                .param(PARAM_ID, linkId)
                .query(pendingLinkRefRowMapper)
                .optional();
        if (pending.isEmpty()) {
            return false;
        }

        var effectiveClientId = pending.get().clientId();
        final var caregiverId = pending.get().caregiverId();

        if (seniorAccountId != null) {
            final var existingClientId = jdbcClient.sql(SELECT_CLIENT_ID_BY_ACCOUNT_SQL)
                    .param(PARAM_ACCOUNT_ID, seniorAccountId)
                    .query(Long.class)
                    .optional();

            if (existingClientId.isEmpty()) {
                jdbcClient.sql(ATTACH_CLIENT_ACCOUNT_SQL)
                        .param(PARAM_ACCOUNT_ID, seniorAccountId)
                        .param(PARAM_CLIENT_ID, effectiveClientId)
                        .update();
            } else if (existingClientId.get() != effectiveClientId) {
                final var targetClientId = existingClientId.get();
                final var alreadyLinked = jdbcClient.sql(EXISTS_OTHER_LIVE_LINK_SQL)
                        .param(PARAM_CLIENT_ID, targetClientId)
                        .param(PARAM_CAREGIVER_ID, caregiverId)
                        .param(PARAM_ID, linkId)
                        .query(Boolean.class)
                        .single();
                if (alreadyLinked) {
                    return false;
                }
                final var oldClientId = effectiveClientId;
                jdbcClient.sql(REASSIGN_PENDING_LINK_CLIENT_SQL)
                        .param(PARAM_CLIENT_ID, targetClientId)
                        .param(PARAM_ID, linkId)
                        .update();
                jdbcClient.sql(DELETE_ORPHAN_CLIENT_SQL)
                        .param(PARAM_CLIENT_ID, oldClientId)
                        .update();
                effectiveClientId = targetClientId;
            }
        }

        final var consentId = jdbcClient.sql(INSERT_CONSENT_SQL)
                .param("source", source.name())
                .param(PARAM_ACCOUNT_ID, seniorAccountId, Types.BIGINT)
                .param(PARAM_CLIENT_ID, effectiveClientId)
                .param("recordedBy", recordedBy, Types.BIGINT)
                .param("policyVersion", policyVersion)
                .param("givenAt", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Long.class)
                .single();

        return jdbcClient.sql(ACTIVATE_LINK_SQL)
                .param("consentId", consentId)
                .param("decidedAt", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .param(PARAM_ID, linkId)
                .update() > 0;
    }

    @Override
    public boolean rejectPending(final long linkId, final Instant now) {
        return jdbcClient.sql(REJECT_PENDING_SQL)
                .param("decidedAt", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .param(PARAM_ID, linkId)
                .update() > 0;
    }

    @Override
    public boolean revokeByCaregiver(final long linkId, final long caregiverId, final Instant now) {
        final var updated = jdbcClient.sql(REVOKE_BY_CAREGIVER_SQL)
                .param(PARAM_ID, linkId)
                .param(PARAM_CAREGIVER_ID, caregiverId)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        if (updated == 0) {
            return false;
        }
        withdrawConsent(linkId, now);
        return true;
    }

    @Override
    public boolean revokeActiveByClientAccount(final long linkId, final long accountId, final Instant now) {
        final var updated = jdbcClient.sql(REVOKE_ACTIVE_BY_CLIENT_SQL)
                .param(PARAM_ID, linkId)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        if (updated == 0) {
            return false;
        }
        withdrawConsent(linkId, now);
        return true;
    }

    @Override
    public boolean canUseClientForRequest(final long accountId, final long clientId) {
        return jdbcClient.sql(CAN_USE_CLIENT_FOR_REQUEST_SQL)
                .param(PARAM_ACCOUNT_ID, accountId)
                .param(PARAM_CLIENT_ID, clientId)
                .query(Boolean.class)
                .single();
    }

    private void withdrawConsent(final long linkId, final Instant now) {
        jdbcClient.sql(WITHDRAW_LINK_CONSENT_SQL)
                .param(PARAM_ID, linkId)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
    }
}
