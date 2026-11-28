package com.drobnapomoc.drobnapomoc.assignment.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentClient;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentContractor;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.DecisionChannel;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class AssignmentRowMapper implements RowMapper<Assignment> {

    @Override
    public Assignment mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new Assignment(
                rs.getLong("id"),
                AssignmentStatus.valueOf(rs.getString("status")),
                rs.getLong("request_id"),
                rs.getLong("offer_id"),
                rs.getLong("category_id"),
                rs.getString("description"),
                toInstant(rs.getObject("preferred_from", OffsetDateTime.class)),
                toInstant(rs.getObject("preferred_to", OffsetDateTime.class)),
                new AssignmentClient(
                        rs.getString("client_first_name"),
                        rs.getString("client_last_name"),
                        rs.getString("client_phone"),
                        rs.getString("client_street"),
                        rs.getString("client_house_number"),
                        rs.getString("client_apartment_number"),
                        rs.getString("client_postal_code"),
                        rs.getLong("client_district_id")
                ),
                new AssignmentContractor(
                        rs.getLong("contractor_id"),
                        rs.getString("contractor_first_name"),
                        rs.getString("contractor_last_name"),
                        rs.getString("contractor_phone")
                ),
                rs.getObject("scheduled_start", OffsetDateTime.class).toInstant(),
                rs.getLong("price_minor"),
                rs.getString("visit_code"),
                toInstant(rs.getObject("started_at", OffsetDateTime.class)),
                rs.getObject("work_done", Boolean.class),
                toInstant(rs.getObject("work_done_at", OffsetDateTime.class)),
                channel(rs.getString("work_done_via")),
                rs.getObject("quality_ok", Boolean.class),
                toInstant(rs.getObject("quality_at", OffsetDateTime.class)),
                channel(rs.getString("quality_via")),
                toInstant(rs.getObject("cancelled_at", OffsetDateTime.class)),
                rs.getString("cancel_reason"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant()
        );
    }

    private static @Nullable DecisionChannel channel(final @Nullable String value) {
        return value != null ? DecisionChannel.valueOf(value) : null;
    }
}
