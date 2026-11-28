package com.drobnapomoc.drobnapomoc.offer.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferContractor;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class OfferRowMapper implements RowMapper<Offer> {

    @Override
    public Offer mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        final var decidedViaValue = rs.getString("decided_via");
        return new Offer(
                rs.getLong("id"),
                rs.getLong("request_id"),
                new OfferContractor(
                        rs.getLong("contractor_id"),
                        rs.getString("contractor_first_name"),
                        rs.getString("contractor_last_name")
                ),
                rs.getLong("price_minor"),
                rs.getObject("proposed_start", OffsetDateTime.class).toInstant(),
                rs.getObject("estimated_duration_minutes", Integer.class),
                rs.getString("message"),
                OfferStatus.valueOf(rs.getString("status")),
                rs.getObject("submitted_at", OffsetDateTime.class).toInstant(),
                toInstant(rs.getObject("decided_at", OffsetDateTime.class)),
                decidedViaValue != null ? DecisionChannel.valueOf(decidedViaValue) : null
        );
    }
}
