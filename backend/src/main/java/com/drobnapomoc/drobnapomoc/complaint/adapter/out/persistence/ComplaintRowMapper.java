package com.drobnapomoc.drobnapomoc.complaint.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class ComplaintRowMapper implements RowMapper<Complaint> {

    @Override
    public Complaint mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new Complaint(
                rs.getLong(ComplaintColumn.ID.getColumn()),
                rs.getLong(ComplaintColumn.ASSIGNMENT_ID.getColumn()),
                rs.getLong(ComplaintColumn.REQUEST_ID.getColumn()),
                rs.getLong(ComplaintColumn.CONTRACTOR_ID.getColumn()),
                ComplaintStatus.valueOf(rs.getString(ComplaintColumn.STATUS.getColumn())),
                rs.getString(ComplaintColumn.DESCRIPTION.getColumn()),
                rs.getObject(ComplaintColumn.OPENED_BY.getColumn(), Long.class),
                rs.getObject(ComplaintColumn.HANDLED_BY.getColumn(), Long.class),
                toDecision(rs.getString(ComplaintColumn.DECISION.getColumn())),
                rs.getString(ComplaintColumn.DECISION_NOTE.getColumn()),
                rs.getObject(ComplaintColumn.OPENED_AT.getColumn(), OffsetDateTime.class).toInstant(),
                toInstant(rs.getObject(ComplaintColumn.CLOSED_AT.getColumn(), OffsetDateTime.class))
        );
    }

    private static @Nullable ComplaintDecision toDecision(final @Nullable String value) {
        return value != null ? ComplaintDecision.valueOf(value) : null;
    }
}
