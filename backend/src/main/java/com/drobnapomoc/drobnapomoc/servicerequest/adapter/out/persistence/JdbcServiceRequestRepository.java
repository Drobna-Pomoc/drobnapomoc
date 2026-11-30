package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestRepository;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.NewServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestRecipients;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import com.drobnapomoc.drobnapomoc.shared.persistence.OffsetPagination;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcServiceRequestRepository implements ServiceRequestRepository {

    private static final String INSERT_CLIENT_SQL = """
            INSERT INTO client (first_name, last_name, phone, street, house_number, apartment_number, postal_code, district_id)
            VALUES (:firstName, :lastName, :phone, :street, :houseNumber, :apartmentNumber, :postalCode, :districtId)
            RETURNING id
            """;

    private static final String INSERT_SERVICE_REQUEST_SQL = """
            INSERT INTO service_request (client_id, category_id, description, preferred_from, preferred_to,
                                         notify_target, expires_at, channel, created_by, status,
                                         estimate_min_minor, estimate_max_minor, estimated_at)
            VALUES (:clientId, :categoryId, :description, :preferredFrom, :preferredTo,
                    CAST(:notifyTarget AS notify_target), :expiresAt, CAST(:channel AS request_channel), :createdBy,
                    CAST(:status AS service_request_status), :estimateMinMinor, :estimateMaxMinor, :estimatedAt)
            RETURNING id
            """;

    private static final String SELECT_SERVICE_REQUEST = """
            SELECT r.id, r.client_id, r.status, r.channel, r.category_id, r.description, r.preferred_from, r.preferred_to,
                   r.notify_target, r.estimate_min_minor, r.estimate_max_minor, r.estimated_at, r.expires_at,
                   r.created_by, r.cancel_reason, r.created_at, r.updated_at,
                   c.first_name, c.last_name, c.phone, c.street, c.house_number, c.apartment_number,
                   c.postal_code, c.district_id
            FROM service_request r
            JOIN client c ON c.id = r.client_id
            """;

    /** Selects no personal data of the client on purpose: contractors see only the district. */
    private static final String SELECT_OPEN_LISTING = """
            SELECT r.id, r.status, r.category_id, r.description, r.preferred_from, r.preferred_to,
                   c.district_id, r.estimate_min_minor, r.estimate_max_minor, r.expires_at, r.created_at
            FROM service_request r
            JOIN client c ON c.id = r.client_id
            WHERE r.status IN ('NEW', 'PRICED') AND r.expires_at > :now
            """;

    private static final String ACCESSIBLE_BY_ACCOUNT = """
            (r.created_by = :accountId
             OR c.account_id = :accountId
             OR EXISTS (
                 SELECT 1
                 FROM client_caregiver cc
                 WHERE cc.client_id = r.client_id
                   AND cc.caregiver_id = :accountId
                   AND cc.status = 'ACTIVE'
             ))""";

    private static final String NEWEST_FIRST = "ORDER BY r.created_at DESC, r.id DESC";

    private static final String SELECT_BY_ID_SQL = SELECT_SERVICE_REQUEST + "WHERE r.id = :id";
    private static final String SELECT_BY_ID_AND_CREATOR_SQL =
            SELECT_SERVICE_REQUEST + "WHERE r.id = :id AND " + ACCESSIBLE_BY_ACCOUNT;
    private static final String SELECT_BY_CREATOR_SQL =
            SELECT_SERVICE_REQUEST + "WHERE " + ACCESSIBLE_BY_ACCOUNT + " " + NEWEST_FIRST;
    private static final String SELECT_OPEN_BY_ID_SQL = SELECT_OPEN_LISTING + "AND r.id = :id";
    private static final String SELECT_OFFER_VIEW_BY_ID_SQL =
            "SELECT id, status, expires_at, created_by FROM service_request WHERE id = :id";
    private static final String SELECT_RECIPIENTS_BY_ID_SQL = """
            SELECT r.id, r.notify_target, r.expires_at,
                   c.phone AS client_phone, a.phone AS creator_phone
            FROM service_request r
            JOIN client c ON c.id = r.client_id
            LEFT JOIN account a ON a.id = r.created_by
            WHERE r.id = :id
            """;
    private static final String CAN_MANAGE_REQUEST_SQL = """
            SELECT EXISTS (
                SELECT 1
                FROM service_request r
                JOIN client c ON c.id = r.client_id
                WHERE r.id = :id
                  AND""" + " " + ACCESSIBLE_BY_ACCOUNT + "\n)";
    private static final String MARK_ACCEPTED_SQL = """
            UPDATE service_request
            SET status = 'ACCEPTED',
                updated_at = :now
            WHERE id = :id
              AND status IN ('NEW', 'PRICED')
              AND expires_at > :now
            """;

    private static final String CHANGE_STATUS_SQL = """
            UPDATE service_request
            SET status = CAST(:to AS service_request_status),
                updated_at = :now
            WHERE id = :id
              AND CAST(status AS text) IN (:from)
            """;

    private static final String CANCEL_SQL = """
            UPDATE service_request
            SET status = 'CANCELLED',
                cancel_reason = :reason,
                updated_at = :now
            WHERE id = :id
              AND status IN ('NEW', 'PRICED')
            """;

    private static final String EXPIRE_OVERDUE_SQL = """
            UPDATE service_request
            SET status = 'EXPIRED',
                updated_at = :now
            WHERE status IN ('NEW', 'PRICED')
              AND expires_at <= :now
            RETURNING id
            """;

    private static final String REOPEN_SQL = """
            UPDATE service_request
            SET status = CASE WHEN estimate_min_minor IS NOT NULL
                              THEN CAST('PRICED' AS service_request_status)
                              ELSE CAST('NEW' AS service_request_status) END,
                expires_at = CASE WHEN expires_at <= :now THEN :extendedExpiresAt ELSE expires_at END,
                updated_at = :now
            WHERE id = :id
              AND status IN ('ACCEPTED', 'IN_PROGRESS', 'UNDER_REVIEW')
            """;

    private final JdbcClient jdbcClient;
    private final ServiceRequestRowMapper serviceRequestRowMapper;
    private final ServiceRequestListingRowMapper serviceRequestListingRowMapper;
    private final ServiceRequestOfferViewRowMapper serviceRequestOfferViewRowMapper;
    private final ServiceRequestRecipientsRowMapper serviceRequestRecipientsRowMapper;

    @Override
    @Transactional
    public ServiceRequest create(final NewServiceRequest request) {
        final var estimate = request.estimate();
        final var clientId = request.existingClientId() != null
                ? request.existingClientId()
                : insertClient(Objects.requireNonNull(request.client()));

        final var id = jdbcClient.sql(INSERT_SERVICE_REQUEST_SQL)
                .param("clientId", clientId)
                .param("categoryId", request.categoryId())
                .param("description", request.description())
                .param("preferredFrom", toOffsetDateTime(request.preferredFrom()), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("preferredTo", toOffsetDateTime(request.preferredTo()), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("notifyTarget", request.notifyTarget().name())
                .param("expiresAt", toOffsetDateTime(request.expiresAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("channel", request.channel().name())
                .param("createdBy", request.createdBy(), Types.BIGINT)
                .param("status", request.status().name())
                .param("estimateMinMinor", estimate != null ? estimate.minMinor() : null, Types.BIGINT)
                .param("estimateMaxMinor", estimate != null ? estimate.maxMinor() : null, Types.BIGINT)
                .param("estimatedAt", toOffsetDateTime(request.estimatedAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Long.class)
                .single();

        return findById(id)
                .orElseThrow(() -> new IllegalStateException("Stored service request not found: " + id));
    }

    @Override
    public Optional<ServiceRequest> findById(final long id) {
        return jdbcClient.sql(SELECT_BY_ID_SQL)
                .param("id", id)
                .query(serviceRequestRowMapper)
                .optional();
    }

    @Override
    public Optional<ServiceRequest> findByIdAndCreator(final long id, final long accountId) {
        return jdbcClient.sql(SELECT_BY_ID_AND_CREATOR_SQL)
                .param("id", id)
                .param("accountId", accountId)
                .query(serviceRequestRowMapper)
                .optional();
    }

    @Override
    public List<ServiceRequest> findByCreator(final long accountId) {
        return jdbcClient.sql(SELECT_BY_CREATOR_SQL)
                .param("accountId", accountId)
                .query(serviceRequestRowMapper)
                .list();
    }

    @Override
    public Page<ServiceRequest> findAll(final PageRequest page) {
        return OffsetPagination.fetch(jdbcClient, SELECT_SERVICE_REQUEST, NEWEST_FIRST, new MapSqlParameterSource(), serviceRequestRowMapper, page);
    }

    @Override
    public Page<ServiceRequestListing> findOpen(final Instant now, final PageRequest page) {
        final var params = new MapSqlParameterSource();
        params.addValue("now", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE);
        return OffsetPagination.fetch(
                jdbcClient,
                SELECT_OPEN_LISTING,
                NEWEST_FIRST,
                params,
                serviceRequestListingRowMapper,
                page
        );
    }

    @Override
    public Optional<ServiceRequestListing> findOpenById(final long id, final Instant now) {
        return jdbcClient.sql(SELECT_OPEN_BY_ID_SQL)
                .param("now", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("id", id)
                .query(serviceRequestListingRowMapper)
                .optional();
    }

    @Override
    public Optional<ServiceRequestOfferView> findOfferViewById(final long id) {
        return jdbcClient.sql(SELECT_OFFER_VIEW_BY_ID_SQL)
                .param("id", id)
                .query(serviceRequestOfferViewRowMapper)
                .optional();
    }

    @Override
    public Optional<ServiceRequestRecipients> findRecipients(final long id) {
        return jdbcClient.sql(SELECT_RECIPIENTS_BY_ID_SQL)
                .param("id", id)
                .query(serviceRequestRecipientsRowMapper)
                .optional();
    }

    @Override
    public boolean canManageRequest(final long id, final long accountId) {
        return jdbcClient.sql(CAN_MANAGE_REQUEST_SQL)
                .param("id", id)
                .param("accountId", accountId)
                .query(Boolean.class)
                .single();
    }

    private long insertClient(final com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient client) {
        return jdbcClient.sql(INSERT_CLIENT_SQL)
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
    }

    @Override
    public boolean markAccepted(final long id, final Instant now) {
        final var updated = jdbcClient.sql(MARK_ACCEPTED_SQL)
                .param("id", id)
                .param("now", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public boolean changeStatus(
            final long id,
            final Set<ServiceRequestStatus> from,
            final ServiceRequestStatus to,
            final Instant now
    ) {
        final var updated = jdbcClient.sql(CHANGE_STATUS_SQL)
                .param("id", id)
                .param("from", from.stream().map(Enum::name).toList())
                .param("to", to.name())
                .param("now", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public boolean reopen(final long id, final Instant now, final Instant extendedExpiresAt) {
        final var updated = jdbcClient.sql(REOPEN_SQL)
                .param("id", id)
                .param("now", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("extendedExpiresAt", toOffsetDateTime(extendedExpiresAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public boolean cancel(final long id, final String reason, final Instant now) {
        final var updated = jdbcClient.sql(CANCEL_SQL)
                .param("id", id)
                .param("reason", reason)
                .param("now", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public List<Long> expireOverdue(final Instant now) {
        return jdbcClient.sql(EXPIRE_OVERDUE_SQL)
                .param("now", toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Long.class)
                .list()
                .stream()
                .sorted()
                .toList();
    }
}
