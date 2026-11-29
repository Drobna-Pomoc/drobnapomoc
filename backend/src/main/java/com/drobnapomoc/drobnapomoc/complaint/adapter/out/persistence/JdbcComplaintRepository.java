package com.drobnapomoc.drobnapomoc.complaint.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.complaint.application.port.out.ComplaintRepository;
import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import com.drobnapomoc.drobnapomoc.complaint.domain.NewComplaint;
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
import java.util.Optional;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toOffsetDateTime;

@Repository
@RequiredArgsConstructor
class JdbcComplaintRepository implements ComplaintRepository {

    private static final String SELECT_COMPLAINT = """
            SELECT c.id, c.assignment_id, a.request_id, a.contractor_id, c.status, c.description,
                   c.opened_by, c.handled_by, c.decision, c.decision_note, c.opened_at, c.closed_at
            FROM complaint c
            JOIN assignment a ON a.id = c.assignment_id
            JOIN service_request r ON r.id = a.request_id
            JOIN client cl ON cl.id = r.client_id
            """;

    private static final String NEWEST_FIRST = " ORDER BY c.opened_at DESC, c.id DESC";

    private static final String SELECT_BY_ID_SQL = SELECT_COMPLAINT + "WHERE c.id = :id";
    private static final String SELECT_ACTIVE_BY_REQUEST_AND_CREATOR_SQL = SELECT_COMPLAINT
            + "WHERE a.request_id = :requestId AND a.cancelled_at IS NULL AND ("
            + "r.created_by = :creatorId OR cl.account_id = :creatorId OR EXISTS ("
            + "SELECT 1 FROM client_caregiver cc "
            + "WHERE cc.client_id = r.client_id AND cc.caregiver_id = :creatorId AND cc.status = 'ACTIVE'))";
    private static final String SELECT_BY_ASSIGNMENT_AND_CONTRACTOR_SQL = SELECT_COMPLAINT
            + "WHERE c.assignment_id = :assignmentId AND a.contractor_id = :contractorId";

    private static final String INSERT_SQL = """
            INSERT INTO complaint (assignment_id, description, opened_by, opened_at)
            VALUES (:assignmentId, :description, :openedBy, :openedAt)
            RETURNING id
            """;

    private static final String START_REVIEW_SQL = """
            UPDATE complaint
            SET status = 'IN_REVIEW',
                handled_by = :handledBy
            WHERE id = :id
              AND status = 'OPEN'
            """;

    private static final String CLOSE_SQL = """
            UPDATE complaint
            SET status = 'CLOSED',
                handled_by = :handledBy,
                decision = CAST(:decision AS complaint_decision),
                decision_note = :decisionNote,
                closed_at = :closedAt
            WHERE id = :id
              AND status IN ('OPEN', 'IN_REVIEW')
            """;

    private static final String PARAM_ID = "id";
    private static final String PARAM_HANDLED_BY = "handledBy";

    private final JdbcClient jdbcClient;
    private final ComplaintRowMapper rowMapper;

    @Override
    public Complaint create(final NewComplaint complaint) {
        final var id = jdbcClient.sql(INSERT_SQL)
                .param("assignmentId", complaint.assignmentId())
                .param("description", complaint.description())
                .param("openedBy", complaint.openedBy(), Types.BIGINT)
                .param("openedAt", toOffsetDateTime(complaint.openedAt()), Types.TIMESTAMP_WITH_TIMEZONE)
                .query(Long.class)
                .single();

        return findById(id)
                .orElseThrow(() -> new IllegalStateException("Stored complaint not found: " + id));
    }

    @Override
    public Optional<Complaint> findById(final long id) {
        return jdbcClient.sql(SELECT_BY_ID_SQL)
                .param(PARAM_ID, id)
                .query(rowMapper)
                .optional();
    }

    @Override
    public Optional<Complaint> findActiveByRequestAndCreator(final long serviceRequestId, final long creatorId) {
        return jdbcClient.sql(SELECT_ACTIVE_BY_REQUEST_AND_CREATOR_SQL)
                .param("requestId", serviceRequestId)
                .param("creatorId", creatorId)
                .query(rowMapper)
                .optional();
    }

    @Override
    public Optional<Complaint> findByAssignmentAndContractor(final long assignmentId, final long contractorId) {
        return jdbcClient.sql(SELECT_BY_ASSIGNMENT_AND_CONTRACTOR_SQL)
                .param("assignmentId", assignmentId)
                .param("contractorId", contractorId)
                .query(rowMapper)
                .optional();
    }

    @Override
    public Page<Complaint> findAll(final @Nullable ComplaintStatus status, final PageRequest page) {
        final var conditions = new ArrayList<String>();
        final var params = new MapSqlParameterSource();
        if (status != null) {
            conditions.add("c.status = CAST(:status AS complaint_status)");
            params.addValue("status", status.name());
        }
        return OffsetPagination.fetch(
                jdbcClient,
                SELECT_COMPLAINT + OffsetPagination.where(conditions),
                NEWEST_FIRST,
                params,
                rowMapper,
                page
        );
    }

    @Override
    public boolean startReview(final long id, final long handledBy) {
        return jdbcClient.sql(START_REVIEW_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_HANDLED_BY, handledBy)
                .update() > 0;
    }

    @Override
    public boolean close(
            final long id,
            final long handledBy,
            final ComplaintDecision decision,
            final String decisionNote,
            final Instant closedAt
    ) {
        return jdbcClient.sql(CLOSE_SQL)
                .param(PARAM_ID, id)
                .param(PARAM_HANDLED_BY, handledBy)
                .param("decision", decision.name())
                .param("decisionNote", decisionNote)
                .param("closedAt", toOffsetDateTime(closedAt), Types.TIMESTAMP_WITH_TIMEZONE)
                .update() > 0;
    }
}
