package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
import com.drobnapomoc.drobnapomoc.shared.persistence.ServiceRequestColumn;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

@Component
class ServiceRequestOfferViewRowMapper implements RowMapper<ServiceRequestOfferView> {

    @Override
    public ServiceRequestOfferView mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new ServiceRequestOfferView(
                rs.getLong(ServiceRequestColumn.ID.getColumn()),
                ServiceRequestStatus.valueOf(rs.getString(ServiceRequestColumn.STATUS.getColumn())),
                rs.getObject(ServiceRequestColumn.EXPIRES_AT.getColumn(), OffsetDateTime.class).toInstant(),
                rs.getObject(ServiceRequestColumn.CREATED_BY.getColumn(), Long.class)
        );
    }
}
