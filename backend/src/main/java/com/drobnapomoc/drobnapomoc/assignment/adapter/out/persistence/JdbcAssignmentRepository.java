package com.drobnapomoc.drobnapomoc.assignment.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.assignment.application.port.out.AssignmentRepository;
import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.NewAssignment;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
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
import java.util.Optional;
import java.util.Set;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcAssignmentRepository implements AssignmentRepository {

    private static final String SELECT_ASSIGNMENT = """
            SELECT a.id, a.status, a.request_id, a.offer_id, a.contractor_id, a.scheduled_start, a.price_minor,
                   a.visit_code, a.started_at, a.finished_at, a.work_done, a.work_done_at, a.work_done_via,
                   a.quality_ok, a.quality_at, a.quality_via, a.cancelled_at, a.cancel_reason, a.created_at,
                   r.category_id, r.description, r.preferred_from, r.preferred_to,
                   c.first_name, c.last_name, c.phone, c.street, c.house_number, c.apartment_number,
                   c.postal_code, c.district_id,
                   ca.first_name AS contractor_first_name, ca.last_name AS contractor_last_name,
                   ca.phone AS contractor_phone
            FROM assignment a
            JOIN service_request r ON r.id = a.request_id
            JOIN client c ON c.id = r.client_id
            JOIN account ca ON ca.id = a.contractor_id
            """;

    private static final String NEWEST_FIRST = " ORDER BY a.created_at DESC, a.id DESC";

    private static final String SELECT_BY_ID_SQL = SELECT_ASSIGNMENT + "WHERE a.id = :id";
    private static final String SELECT_BY_ID_AND_CONTRACTOR_SQL =
            SELECT_ASSIGNMENT + "WHERE a.id = :id AND a.contractor_id = :contractorId";
    private static final String SELECT_ACTIVE_BY_REQUEST_SQL = SELECT_ASSIGNMENT
            + "WHERE a.request_id = :requestId AND a.cancelled_at IS NULL";
    private static final String SELECT_ACTIVE_BY_REQUEST_AND_CREATOR_SQL = SELECT_ASSIGNMENT
            + "WHERE a.request_id = :requestId AND a.cancelled_at IS NULL AND ("
            + "r.created_by = :creatorId OR c.account_id = :creatorId OR EXISTS ("
            + "SELECT 1 FROM client_caregiver cc "
            + "WHERE cc.client_id = r.client_id AND cc.caregiver_id = :creatorId AND cc.status = 'ACTIVE'))";

    private static final String INSERT_SQL = """
            INSERT INTO assignment (request_id, offer_id, contractor_id, scheduled_start, price_minor, visit_code, created_at)
            VALUES (:requestId, :offerId, :contractorId, :scheduledStart, :priceMinor, :visitCode, :createdAt)
            RETURNING id
            """;

    private static final String MARK_STARTED_SQL = """
            UPDATE assignment
            SET status = 'IN_PROGRESS',
                started_at = :now
            WHERE id = :id
              AND status = 'ASSIGNED'
            """;

    private static final String MARK_FINISHED_SQL = """
            UPDATE assignment
            SET finished_at = :now
            WHERE id = :id
              AND finished_at IS NULL
              AND status IN ('ASSIGNED', 'IN_PROGRESS')
            """;

    private static final String CONFIRM_WORK_SQL = """
            UPDATE assignment
            SET status = CASE WHEN :workDone
                              THEN CAST('WORK_CONFIRMED' AS assignment_status)
                              ELSE CAST('UNDER_REVIEW' AS assignment_status) END,
                work_done = :workDone,
                work_done_at = :now,
                work_done_via = CAST(:via AS decision_channel)
            WHERE id = :id
              AND status IN ('ASSIGNED', 'IN_PROGRESS')
            """;

    private static final String CONFIRM_QUALITY_SQL = """
            UPDATE assignment
            SET status = CASE WHEN :qualityOk
                              THEN CAST('COMPLETED' AS assignment_status)
                              ELSE CAST('DISPUTED' AS assignment_status) END,
                quality_ok = :qualityOk,
                quality_at = :now,
                quality_via = CAST(:via AS decision_channel)
            WHERE id = :id
              AND status = 'WORK_CONFIRMED'
            """;

    private static final String RESOLVE_DISPUTE_SQL = """
            UPDATE assignment
            SET status = CAST(:status AS assignment_status)
            WHERE id = :id
              AND status = 'DISPUTED'
            """;

    private static final String CANCEL_SQL = """
            UPDATE assignment
            SET status = 'CANCELLED',
                cancelled_at = :now,
                cancelled_by = :cancelledBy,
                cancel_reason = :reason
            WHERE id = :id
              AND CAST(status AS text) IN (:from)
            """;

    private static final String PARAM_ID = "id";
    private static final String PARAM_NOW = "now";
    private static final String PARAM_VIA = "via";

    private final JdbcClient jdbcClient;
    private final AssignmentRowMapper rowMapper;

    @Override
    public Assignment create(final NewAssignment assignment) {
        final var id = jdbcClient.sql(INSERT_SQL)
                .param("requestId", assignment.serviceRequestId())
                .param("offerId", assignment.offerId())
                .param("contractorId", assignment.contractorId())
                .param("scheduledStart", toOffsetDateTime(assignment.scheduledStart()), Types.TIMESTAMP_WITH_TIMEZONE)
                .param("priceMinor", assignment.priceMinor())
                .param("visitCode", assignment.visitCode())
                .param("createdAt", toOffsetDateTime(assignment.createdAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Long.class)
                .single();

        return findById(id)
                .orElseThrow(() -> new IllegalStateException("Stored assignment not found: " + id));
    }

    @Override
    public Optional<Assignment> findById(final long id) {
        return jdbcClient.sql(SELECT_BY_ID_SQL)
                .param(PARAM_ID, id)
                .query(rowMapper)
                .optional();
    }

    @Override
    public Optional<Assignment> findByIdAndContractor(final long id, final long contractorId) {
        return jdbcClient.sql(SELECT_BY_ID_AND_CONTRACTOR_SQL)
                .param(PARAM_ID, id)
                .param("contractorId", contractorId)
                .query(rowMapper)
                .optional();
    }

    @Override
    public Optional<Assignment> findActiveByRequestAndCreator(final long serviceRequestId, final long creatorId) {
        return jdbcClient.sql(SELECT_ACTIVE_BY_REQUEST_AND_CREATOR_SQL)
                .param("requestId", serviceRequestId)
                .param("creatorId", creatorId)
                .query(rowMapper)
                .optional();
    }

    @Override
    public Optional<Assignment> findActiveByRequest(final long serviceRequestId) {
        return jdbcClient.sql(SELECT_ACTIVE_BY_REQUEST_SQL)
                .param("requestId", serviceRequestId)
                .query(rowMapper)
                .optional();
    }

    @Override
    public Page<Assignment> findByContractor(final long contractorId, final PageRequest page) {
        final var conditions = new ArrayList<String>();
        final var params = new MapSqlParameterSource();
        conditions.add("a.contractor_id = :contractorId");
        params.addValue("contractorId", contractorId);
        return findPage(conditions, page, params);
    }

    @Override
    public Page<Assignment> findAll(final @Nullable AssignmentStatus status, final PageRequest page) {
        final var conditions = new ArrayList<String>();
        final var params = new MapSqlParameterSource();
        if (status != null) {
            conditions.add("a.status = CAST(:status AS assignment_status)");
            params.addValue("status", status.name());
        }
        return findPage(conditions, page, params);
    }

    @Override
    public boolean markStarted(final long id, final Instant now) {
        return jdbcClient.sql(MARK_STARTED_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update() > 0;
    }

    @Override
    public boolean markFinished(final long id, final Instant now) {
        return jdbcClient.sql(MARK_FINISHED_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update() > 0;
    }

    @Override
    public boolean confirmWork(final long id, final boolean workDone, final Instant now, final DecisionChannel via) {
        return jdbcClient.sql(CONFIRM_WORK_SQL)
                .param(PARAM_ID, id)
                .param("workDone", workDone)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .param(PARAM_VIA, via.name())
                .update() > 0;
    }

    @Override
    public boolean confirmQuality(final long id, final boolean qualityOk, final Instant now, final DecisionChannel via) {
        return jdbcClient.sql(CONFIRM_QUALITY_SQL)
                .param(PARAM_ID, id)
                .param("qualityOk", qualityOk)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .param(PARAM_VIA, via.name())
                .update() > 0;
    }

    @Override
    public boolean resolveDispute(final long id, final AssignmentStatus targetStatus) {
        return jdbcClient.sql(RESOLVE_DISPUTE_SQL)
                .param(PARAM_ID, id)
                .param("status", targetStatus.name())
                .update() > 0;
    }

    @Override
    public boolean cancel(
            final long id,
            final Set<AssignmentStatus> from,
            final long cancelledBy,
            final String reason,
            final Instant now
    ) {
        return jdbcClient.sql(CANCEL_SQL)
                .param(PARAM_ID, id)
                .param("from", from.stream().map(Enum::name).toList())
                .param("cancelledBy", cancelledBy)
                .param("reason", reason)
                .param(PARAM_NOW, toOffsetDateTime(now), Types.TIMESTAMP_WITH_TIMEZONE)
                .update() > 0;
    }

    private Page<Assignment> findPage(
            final List<String> conditions,
            final PageRequest page,
            final MapSqlParameterSource params
    ) {
        return OffsetPagination.fetch(
                jdbcClient,
                SELECT_ASSIGNMENT + OffsetPagination.where(conditions),
                NEWEST_FIRST,
                params,
                rowMapper,
                page
        );
    }
}
