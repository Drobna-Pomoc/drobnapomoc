package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverSummary;
import com.drobnapomoc.drobnapomoc.caregiver.domain.ClientCaregiverLink;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class ClientCaregiverLinkRowMapper implements RowMapper<ClientCaregiverLink> {

    @Override
    public ClientCaregiverLink mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new ClientCaregiverLink(
                rs.getLong(CaregiverLinkColumn.ID.getColumn()),
                rs.getLong(CaregiverLinkColumn.CLIENT_ID.getColumn()),
                CaregiverLinkStatus.valueOf(rs.getString(CaregiverLinkColumn.STATUS.getColumn())),
                new CaregiverSummary(
                        rs.getLong(CaregiverLinkColumn.CAREGIVER_ID.getColumn()),
                        rs.getString(CaregiverLinkColumn.CAREGIVER_FIRST_NAME.getColumn()),
                        rs.getString(CaregiverLinkColumn.CAREGIVER_LAST_NAME.getColumn()),
                        rs.getString(CaregiverLinkColumn.CAREGIVER_PHONE.getColumn())
                ),
                rs.getObject(CaregiverLinkColumn.CREATED_AT.getColumn(), OffsetDateTime.class).toInstant(),
                toInstant(rs.getObject(CaregiverLinkColumn.DECIDED_AT.getColumn(), OffsetDateTime.class)),
                toInstant(rs.getObject(CaregiverLinkColumn.REVOKED_AT.getColumn(), OffsetDateTime.class))
        );
    }
}
