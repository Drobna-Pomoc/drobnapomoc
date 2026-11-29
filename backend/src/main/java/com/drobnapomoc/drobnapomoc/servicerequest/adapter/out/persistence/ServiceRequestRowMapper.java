package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.RequestChannel;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequest;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestClient;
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
class ServiceRequestRowMapper implements RowMapper<ServiceRequest> {

    @Override
    public ServiceRequest mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new ServiceRequest(
                rs.getLong(ServiceRequestColumn.ID.getColumn()),
                rs.getLong(ServiceRequestColumn.CLIENT_ID.getColumn()),
                ServiceRequestStatus.valueOf(rs.getString(ServiceRequestColumn.STATUS.getColumn())),
                RequestChannel.valueOf(rs.getString(ServiceRequestColumn.CHANNEL.getColumn())),
                rs.getLong(ServiceRequestColumn.CATEGORY_ID.getColumn()),
                rs.getString(ServiceRequestColumn.DESCRIPTION.getColumn()),
                toInstant(rs.getObject(ServiceRequestColumn.PREFERRED_FROM.getColumn(), OffsetDateTime.class)),
                toInstant(rs.getObject(ServiceRequestColumn.PREFERRED_TO.getColumn(), OffsetDateTime.class)),
                NotifyTarget.valueOf(rs.getString(ServiceRequestColumn.NOTIFY_TARGET.getColumn())),
                mapClient(rs),
                rs.getObject(ServiceRequestColumn.ESTIMATE_MIN_MINOR.getColumn(), Long.class),
                rs.getObject(ServiceRequestColumn.ESTIMATE_MAX_MINOR.getColumn(), Long.class),
                toInstant(rs.getObject(ServiceRequestColumn.ESTIMATED_AT.getColumn(), OffsetDateTime.class)),
                rs.getObject(ServiceRequestColumn.EXPIRES_AT.getColumn(), OffsetDateTime.class).toInstant(),
                rs.getObject(ServiceRequestColumn.CREATED_BY.getColumn(), Long.class),
                rs.getString(ServiceRequestColumn.CANCEL_REASON.getColumn()),
                rs.getObject(ServiceRequestColumn.CREATED_AT.getColumn(), OffsetDateTime.class).toInstant(),
                rs.getObject(ServiceRequestColumn.UPDATED_AT.getColumn(), OffsetDateTime.class).toInstant()
        );
    }

    private static ServiceRequestClient mapClient(final ResultSet rs) throws SQLException {
        return new ServiceRequestClient(
                rs.getString(ClientColumn.FIRST_NAME.getColumn()),
                rs.getString(ClientColumn.LAST_NAME.getColumn()),
                rs.getString(ClientColumn.PHONE.getColumn()),
                rs.getString(ClientColumn.STREET.getColumn()),
                rs.getString(ClientColumn.HOUSE_NUMBER.getColumn()),
                rs.getString(ClientColumn.APARTMENT_NUMBER.getColumn()),
                rs.getString(ClientColumn.POSTAL_CODE.getColumn()),
                rs.getLong(ClientColumn.DISTRICT_ID.getColumn())
        );
    }
}
