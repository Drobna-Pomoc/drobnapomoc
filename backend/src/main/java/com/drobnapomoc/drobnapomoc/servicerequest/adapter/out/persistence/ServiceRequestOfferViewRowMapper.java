package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestOfferView;
import com.drobnapomoc.drobnapomoc.servicerequest.domain.ServiceRequestStatus;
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
                rs.getLong("id"),
                ServiceRequestStatus.valueOf(rs.getString("status")),
                rs.getObject("expires_at", OffsetDateTime.class).toInstant(),
                rs.getObject("created_by", Long.class)
        );
    }
}
