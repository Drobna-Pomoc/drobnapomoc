package com.drobnapomoc.drobnapomoc.assignment.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentClient;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentContractor;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.shared.persistence.ClientColumn;
import com.drobnapomoc.drobnapomoc.shared.persistence.ServiceRequestColumn;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toDecisionChannel;
import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class AssignmentRowMapper implements RowMapper<Assignment> {

    @Override
    public Assignment mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new Assignment(
                rs.getLong(AssignmentColumn.ID.getColumn()),
                AssignmentStatus.valueOf(rs.getString(AssignmentColumn.STATUS.getColumn())),
                rs.getLong(AssignmentColumn.REQUEST_ID.getColumn()),
                rs.getLong(AssignmentColumn.OFFER_ID.getColumn()),
                rs.getLong(ServiceRequestColumn.CATEGORY_ID.getColumn()),
                rs.getString(ServiceRequestColumn.DESCRIPTION.getColumn()),
                toInstant(rs.getObject(ServiceRequestColumn.PREFERRED_FROM.getColumn(), OffsetDateTime.class)),
                toInstant(rs.getObject(ServiceRequestColumn.PREFERRED_TO.getColumn(), OffsetDateTime.class)),
                new AssignmentClient(
                        rs.getString(ClientColumn.FIRST_NAME.getColumn()),
                        rs.getString(ClientColumn.LAST_NAME.getColumn()),
                        rs.getString(ClientColumn.PHONE.getColumn()),
                        rs.getString(ClientColumn.STREET.getColumn()),
                        rs.getString(ClientColumn.HOUSE_NUMBER.getColumn()),
                        rs.getString(ClientColumn.APARTMENT_NUMBER.getColumn()),
                        rs.getString(ClientColumn.POSTAL_CODE.getColumn()),
                        rs.getLong(ClientColumn.DISTRICT_ID.getColumn())
                ),
                new AssignmentContractor(
                        rs.getLong(AssignmentColumn.CONTRACTOR_ID.getColumn()),
                        rs.getString(AssignmentColumn.CONTRACTOR_FIRST_NAME.getColumn()),
                        rs.getString(AssignmentColumn.CONTRACTOR_LAST_NAME.getColumn()),
                        rs.getString(AssignmentColumn.CONTRACTOR_PHONE.getColumn())
                ),
                rs.getObject(AssignmentColumn.SCHEDULED_START.getColumn(), OffsetDateTime.class).toInstant(),
                rs.getLong(AssignmentColumn.PRICE_MINOR.getColumn()),
                rs.getString(AssignmentColumn.VISIT_CODE.getColumn()),
                toInstant(rs.getObject(AssignmentColumn.STARTED_AT.getColumn(), OffsetDateTime.class)),
                toInstant(rs.getObject(AssignmentColumn.FINISHED_AT.getColumn(), OffsetDateTime.class)),
                rs.getObject(AssignmentColumn.WORK_DONE.getColumn(), Boolean.class),
                toInstant(rs.getObject(AssignmentColumn.WORK_DONE_AT.getColumn(), OffsetDateTime.class)),
                toDecisionChannel(rs.getString(AssignmentColumn.WORK_DONE_VIA.getColumn())),
                rs.getObject(AssignmentColumn.QUALITY_OK.getColumn(), Boolean.class),
                toInstant(rs.getObject(AssignmentColumn.QUALITY_AT.getColumn(), OffsetDateTime.class)),
                toDecisionChannel(rs.getString(AssignmentColumn.QUALITY_VIA.getColumn())),
                toInstant(rs.getObject(AssignmentColumn.CANCELLED_AT.getColumn(), OffsetDateTime.class)),
                rs.getString(AssignmentColumn.CANCEL_REASON.getColumn()),
                rs.getObject(AssignmentColumn.CREATED_AT.getColumn(), OffsetDateTime.class).toInstant()
        );
    }
}
