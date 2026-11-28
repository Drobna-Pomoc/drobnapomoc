package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestListing;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.shared.persistence.ClientColumn;
import com.drobnapomoc.drobnapomoc.shared.persistence.ServiceRequestColumn;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class ServiceRequestListingRowMapper implements RowMapper<ServiceRequestListing> {

    @Override
    public ServiceRequestListing mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new ServiceRequestListing(
                rs.getLong(ServiceRequestColumn.ID.getColumn()),
                ServiceRequestStatus.valueOf(rs.getString(ServiceRequestColumn.STATUS.getColumn())),
                rs.getLong(ServiceRequestColumn.CATEGORY_ID.getColumn()),
                rs.getString(ServiceRequestColumn.DESCRIPTION.getColumn()),
                toInstant(rs.getObject(ServiceRequestColumn.PREFERRED_FROM.getColumn(), OffsetDateTime.class)),
                toInstant(rs.getObject(ServiceRequestColumn.PREFERRED_TO.getColumn(), OffsetDateTime.class)),
                rs.getLong(ClientColumn.DISTRICT_ID.getColumn()),
                rs.getObject(ServiceRequestColumn.ESTIMATE_MIN_MINOR.getColumn(), Long.class),
                rs.getObject(ServiceRequestColumn.ESTIMATE_MAX_MINOR.getColumn(), Long.class),
                rs.getObject(ServiceRequestColumn.EXPIRES_AT.getColumn(), OffsetDateTime.class).toInstant(),
                rs.getObject(ServiceRequestColumn.CREATED_AT.getColumn(), OffsetDateTime.class).toInstant()
        );
    }
}
