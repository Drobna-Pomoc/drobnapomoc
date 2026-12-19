package com.drobnapomoc.drobnapomoc.consent.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.consent.domain.Consent;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentSource;
import com.drobnapomoc.drobnapomoc.consent.domain.ConsentType;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class ConsentRowMapper implements RowMapper<Consent> {

    @Override
    public Consent mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new Consent(
                rs.getLong(ConsentColumn.ID.getColumn()),
                ConsentType.valueOf(rs.getString(ConsentColumn.TYPE.getColumn())),
                ConsentSource.valueOf(rs.getString(ConsentColumn.SOURCE.getColumn())),
                rs.getObject(ConsentColumn.ACCOUNT_ID.getColumn(), Long.class),
                rs.getObject(ConsentColumn.CLIENT_ID.getColumn(), Long.class),
                rs.getObject(ConsentColumn.RECORDED_BY.getColumn(), Long.class),
                rs.getString(ConsentColumn.POLICY_VERSION.getColumn()),
                rs.getObject(ConsentColumn.GIVEN_AT.getColumn(), OffsetDateTime.class).toInstant(),
                toInstant(rs.getObject(ConsentColumn.WITHDRAWN_AT.getColumn(), OffsetDateTime.class))
        );
    }
}
