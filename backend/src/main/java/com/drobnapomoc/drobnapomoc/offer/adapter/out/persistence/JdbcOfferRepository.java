package com.drobnapomoc.drobnapomoc.offer.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.offer.application.port.out.OfferRepository;
import com.drobnapomoc.drobnapomoc.offer.domain.NewOffer;
import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.offer.domain.exception.ActiveOfferAlreadyExistsException;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import com.drobnapomoc.drobnapomoc.shared.persistence.OffsetPagination;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcOfferRepository implements OfferRepository {

    private static final String SELECT_OFFER = """
            SELECT o.id, o.request_id, o.contractor_id, o.price_minor, o.proposed_start,
                   o.estimated_duration_minutes, o.message, o.status, o.submitted_at,
                   o.decided_at, o.decided_via,
                   a.first_name,
                   a.last_name
            FROM offer o
            JOIN account a ON a.id = o.contractor_id
            """;

    private static final String NEWEST_FIRST = "ORDER BY o.submitted_at DESC, o.id DESC";

    private static final String SELECT_BY_ID_SQL = SELECT_OFFER + "WHERE o.id = :id";
    private static final String SELECT_BY_ID_AND_CONTRACTOR_SQL =
            SELECT_OFFER + "WHERE o.id = :id AND o.contractor_id = :contractorId";
    private static final String SELECT_BY_ID_AND_REQUEST_SQL =
            SELECT_OFFER + "WHERE o.id = :id AND o.request_id = :requestId";
    private static final String SELECT_BY_REQUEST_SQL =
            SELECT_OFFER + "WHERE o.request_id = :requestId " + NEWEST_FIRST;

    private static final String INSERT_OFFER_SQL = """
            INSERT INTO offer (request_id, contractor_id, price_minor, proposed_start, estimated_duration_minutes, message)
            VALUES (:requestId, :contractorId, :priceMinor, :proposedStart, :estimatedDurationMinutes, :message)
            RETURNING id
            """;

    private static final String EXISTS_SUBMITTED_SQL =
            "SELECT EXISTS(SELECT 1 FROM offer WHERE request_id = :requestId AND contractor_id = :contractorId AND status = 'SUBMITTED')";

    private static final String WITHDRAW_SQL = """
            UPDATE offer
            SET status = 'WITHDRAWN',
                decided_at = :decidedAt
            WHERE id = :id
              AND status = 'SUBMITTED'
            """;

    private static final String ACCEPT_SQL = """
            UPDATE offer
            SET status = 'ACCEPTED',
                decided_at = :decidedAt,
                decided_via = CAST(:decidedVia AS decision_channel)
            WHERE id = :id
              AND status = 'SUBMITTED'
            """;

    private static final String REJECT_SQL = """
            UPDATE offer
            SET status = 'REJECTED',
                decided_at = :decidedAt,
                decided_via = CAST(:decidedVia AS decision_channel)
            WHERE id = :id
              AND status = 'SUBMITTED'
            """;

    private static final String REJECT_OTHER_SUBMITTED_SQL = """
            UPDATE offer
            SET status = 'REJECTED',
                decided_at = :decidedAt
            WHERE request_id = :requestId
              AND id <> :acceptedOfferId
              AND status = 'SUBMITTED'
            """;

    private static final String CANCEL_ACCEPTED_SQL = """
            UPDATE offer
            SET status = 'CANCELLED',
                decided_at = :decidedAt
            WHERE id = :id
              AND status = 'ACCEPTED'
            """;

    private static final String CANCEL_SUBMITTED_FOR_REQUESTS_SQL = """
            UPDATE offer
            SET status = 'CANCELLED',
                decided_at = :decidedAt
            WHERE request_id IN (:requestIds)
              AND status = 'SUBMITTED'
            """;

    private static final String PARAM_ID = "id";
    private static final String PARAM_REQUEST_ID = "requestId";
    private static final String PARAM_CONTRACTOR_ID = "contractorId";
    private static final String PARAM_DECIDED_AT = "decidedAt";

    private final JdbcClient jdbcClient;
    private final OfferRowMapper offerRowMapper;

    @Override
    public Offer create(final NewOffer offer) {
        final long id;
        try {
            id = jdbcClient.sql(INSERT_OFFER_SQL)
                    .param(PARAM_REQUEST_ID, offer.serviceRequestId())
                    .param(PARAM_CONTRACTOR_ID, offer.contractorId())
                    .param("priceMinor", offer.priceMinor())
                    .param("proposedStart", toOffsetDateTime(offer.proposedStart()), Types.TIMESTAMP_WITH_TIMEZONE)
                    .param("estimatedDurationMinutes", offer.estimatedDurationMinutes(), Types.INTEGER)
                    .param("message", offer.message(), Types.VARCHAR)
                    .query(Long.class)
                    .single();
        } catch (final DuplicateKeyException _) {
            throw new ActiveOfferAlreadyExistsException(offer.serviceRequestId(), offer.contractorId());
        }

        return findById(id)
                .orElseThrow(() -> new IllegalStateException("Stored offer not found: " + id));
    }

    @Override
    public Optional<Offer> findById(final long id) {
        return jdbcClient.sql(SELECT_BY_ID_SQL)
                .param(PARAM_ID, id)
                .query(offerRowMapper)
                .optional();
    }

    @Override
    public Optional<Offer> findByIdAndContractor(final long id, final long contractorId) {
        return jdbcClient.sql(SELECT_BY_ID_AND_CONTRACTOR_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_CONTRACTOR_ID, contractorId)
                .query(offerRowMapper)
                .optional();
    }

    @Override
    public Optional<Offer> findByIdAndRequest(final long id, final long serviceRequestId) {
        return jdbcClient.sql(SELECT_BY_ID_AND_REQUEST_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_REQUEST_ID, serviceRequestId)
                .query(offerRowMapper)
                .optional();
    }

    @Override
    public Page<Offer> findByContractor(final long contractorId, final @Nullable OfferStatus status, final PageRequest page) {
        final var conditions = new ArrayList<String>();
        conditions.add("o.contractor_id = :contractorId");
        final var params = new MapSqlParameterSource();
        params.addValue(PARAM_CONTRACTOR_ID, contractorId);
        if (status != null) {
            conditions.add("o.status = CAST(:status AS offer_status)");
            params.addValue("status", status.name());
        }
        return OffsetPagination.fetch(
                jdbcClient,
                SELECT_OFFER + OffsetPagination.where(conditions),
                NEWEST_FIRST,
                params,
                offerRowMapper,
                page
        );
    }

    @Override
    public List<Offer> findByRequest(final long serviceRequestId) {
        return jdbcClient.sql(SELECT_BY_REQUEST_SQL)
                .param(PARAM_REQUEST_ID, serviceRequestId)
                .query(offerRowMapper)
                .list();
    }

    @Override
    public boolean hasSubmittedOffer(final long serviceRequestId, final long contractorId) {
        return jdbcClient.sql(EXISTS_SUBMITTED_SQL)
                .param(PARAM_REQUEST_ID, serviceRequestId)
                .param(PARAM_CONTRACTOR_ID, contractorId)
                .query(Boolean.class)
                .single();
    }

    @Override
    public boolean withdraw(final long id, final Instant decidedAt) {
        final var updated = jdbcClient.sql(WITHDRAW_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_DECIDED_AT, toOffsetDateTime(decidedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public boolean accept(final long id, final Instant decidedAt, final DecisionChannel channel) {
        final var updated = jdbcClient.sql(ACCEPT_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_DECIDED_AT, toOffsetDateTime(decidedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("decidedVia", channel.name())
                .update();
        return updated > 0;
    }

    @Override
    public boolean reject(final long id, final Instant decidedAt, final DecisionChannel channel) {
        final var updated = jdbcClient.sql(REJECT_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_DECIDED_AT, toOffsetDateTime(decidedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("decidedVia", channel.name())
                .update();
        return updated > 0;
    }

    @Override
    public int rejectOtherSubmitted(final long serviceRequestId, final long acceptedOfferId, final Instant decidedAt) {
        return jdbcClient.sql(REJECT_OTHER_SUBMITTED_SQL)
                .param(PARAM_REQUEST_ID, serviceRequestId)
                .param("acceptedOfferId", acceptedOfferId)
                .param(PARAM_DECIDED_AT, toOffsetDateTime(decidedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
    }

    @Override
    public boolean cancelAccepted(final long id, final Instant decidedAt) {
        final var updated = jdbcClient.sql(CANCEL_ACCEPTED_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_DECIDED_AT, toOffsetDateTime(decidedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
        return updated > 0;
    }

    @Override
    public int cancelSubmittedForRequests(final List<Long> serviceRequestIds, final Instant decidedAt) {
        return jdbcClient.sql(CANCEL_SUBMITTED_FOR_REQUESTS_SQL)
                .param("requestIds", serviceRequestIds)
                .param(PARAM_DECIDED_AT, toOffsetDateTime(decidedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update();
    }
}
