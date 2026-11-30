package com.drobnapomoc.drobnapomoc.accesslink.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.accesslink.domain.AccessToken;
import com.drobnapomoc.drobnapomoc.accesslink.domain.TokenPurpose;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class AccessTokenRowMapper implements RowMapper<AccessToken> {

    @Override
    public AccessToken mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new AccessToken(
                rs.getLong(AccessTokenColumn.ID.getColumn()),
                TokenPurpose.valueOf(rs.getString(AccessTokenColumn.PURPOSE.getColumn())),
                rs.getObject(AccessTokenColumn.REQUEST_ID.getColumn(), Long.class),
                rs.getObject(AccessTokenColumn.ASSIGNMENT_ID.getColumn(), Long.class),
                rs.getObject(AccessTokenColumn.CAREGIVER_LINK_ID.getColumn(), Long.class),
                rs.getObject(AccessTokenColumn.EXPIRES_AT.getColumn(), OffsetDateTime.class).toInstant(),
                toInstant(rs.getObject(AccessTokenColumn.USED_AT.getColumn(), OffsetDateTime.class)),
                toInstant(rs.getObject(AccessTokenColumn.REVOKED_AT.getColumn(), OffsetDateTime.class))
        );
    }
}
