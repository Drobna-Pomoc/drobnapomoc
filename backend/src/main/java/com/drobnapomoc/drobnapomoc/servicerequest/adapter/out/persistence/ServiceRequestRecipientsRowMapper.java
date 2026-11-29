package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.NotifyTarget;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestRecipients;
import com.drobnapomoc.drobnapomoc.shared.persistence.ServiceRequestColumn;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

@Component
class ServiceRequestRecipientsRowMapper implements RowMapper<ServiceRequestRecipients> {

    static final String CLIENT_PHONE = "client_phone";
    static final String CREATOR_PHONE = "creator_phone";

    @Override
    public ServiceRequestRecipients mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new ServiceRequestRecipients(
                rs.getLong(ServiceRequestColumn.ID.getColumn()),
                NotifyTarget.valueOf(rs.getString(ServiceRequestColumn.NOTIFY_TARGET.getColumn())),
                rs.getString(CLIENT_PHONE),
                rs.getString(CREATOR_PHONE),
                rs.getObject(ServiceRequestColumn.EXPIRES_AT.getColumn(), OffsetDateTime.class).toInstant()
        );
    }
}
