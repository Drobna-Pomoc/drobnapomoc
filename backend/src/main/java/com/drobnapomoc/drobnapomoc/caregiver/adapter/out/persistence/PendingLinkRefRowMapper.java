package com.drobnapomoc.drobnapomoc.caregiver.adapter.out.persistence;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;

@Component
class PendingLinkRefRowMapper implements RowMapper<PendingLinkRef> {

    @Override
    public PendingLinkRef mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new PendingLinkRef(
                rs.getLong(CaregiverLinkColumn.CLIENT_ID.getColumn()),
                rs.getLong(CaregiverLinkColumn.CAREGIVER_ID.getColumn())
        );
    }
}
