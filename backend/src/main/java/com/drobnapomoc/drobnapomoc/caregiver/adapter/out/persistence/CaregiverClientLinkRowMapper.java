package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClient;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverClientLink;
import com.drobnapomoc.drobnapomoc.caregiver.domain.CaregiverLinkStatus;
import com.drobnapomoc.drobnapomoc.shared.persistence.ClientColumn;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class CaregiverClientLinkRowMapper implements RowMapper<CaregiverClientLink> {

    @Override
    public CaregiverClientLink mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        final var clientId = rs.getLong(CaregiverLinkColumn.CLIENT_ID.getColumn());
        return new CaregiverClientLink(
                rs.getLong(CaregiverLinkColumn.ID.getColumn()),
                clientId,
                CaregiverLinkStatus.valueOf(rs.getString(CaregiverLinkColumn.STATUS.getColumn())),
                new CaregiverClient(
                        clientId,
                        rs.getObject(ClientColumn.ACCOUNT_ID.getColumn(), Long.class),
                        rs.getString(ClientColumn.FIRST_NAME.getColumn()),
                        rs.getString(ClientColumn.LAST_NAME.getColumn()),
                        rs.getString(ClientColumn.PHONE.getColumn()),
                        rs.getString(ClientColumn.STREET.getColumn()),
                        rs.getString(ClientColumn.HOUSE_NUMBER.getColumn()),
                        rs.getString(ClientColumn.APARTMENT_NUMBER.getColumn()),
                        rs.getString(ClientColumn.POSTAL_CODE.getColumn()),
                        rs.getLong(ClientColumn.DISTRICT_ID.getColumn())
                ),
                rs.getObject(CaregiverLinkColumn.CREATED_AT.getColumn(), OffsetDateTime.class).toInstant(),
                toInstant(rs.getObject(CaregiverLinkColumn.DECIDED_AT.getColumn(), OffsetDateTime.class)),
                toInstant(rs.getObject(CaregiverLinkColumn.REVOKED_AT.getColumn(), OffsetDateTime.class))
        );
    }
}
