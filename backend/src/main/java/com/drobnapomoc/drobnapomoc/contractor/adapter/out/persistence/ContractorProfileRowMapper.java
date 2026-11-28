package com.drobnapomoc.drobnapomoc.contractor.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorVerificationStatus;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Set;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class ContractorProfileRowMapper implements RowMapper<ContractorProfile> {

    @Override
    public ContractorProfile mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new ContractorProfile(
                rs.getLong("account_id"),
                ContractorVerificationStatus.valueOf(rs.getString("verification_status")),
                rs.getString("bio"),
                rs.getString("application_note"),
                rs.getString("rejection_reason"),
                rs.getObject("verified_by", Long.class),
                toInstant(rs.getObject("verified_at", OffsetDateTime.class)),
                rs.getObject("submitted_at", OffsetDateTime.class).toInstant(),
                mapLongSet(rs, "category_ids"),
                mapLongSet(rs, "district_ids")
        );
    }

    private static Set<Long> mapLongSet(final ResultSet rs, final String column) throws SQLException {
        final var sqlArray = rs.getArray(column);
        if (sqlArray == null) {
            return Set.of();
        }
        try {
            final var values = (Long[]) sqlArray.getArray();
            return new LinkedHashSet<>(Arrays.asList(values));
        } finally {
            sqlArray.free();
        }
    }
}
