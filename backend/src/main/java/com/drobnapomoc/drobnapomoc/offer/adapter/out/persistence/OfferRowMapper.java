package com.drobnapomoc.drobnapomoc.offer.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.offer.domain.Offer;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferContractor;
import com.drobnapomoc.drobnapomoc.offer.domain.OfferStatus;
import com.drobnapomoc.drobnapomoc.shared.persistence.AccountColumn;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;

import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toDecisionChannel;
import static com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool.toInstant;

@Component
class OfferRowMapper implements RowMapper<Offer> {

    @Override
    public Offer mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new Offer(
                rs.getLong(OfferColumn.ID.getColumn()),
                rs.getLong(OfferColumn.REQUEST_ID.getColumn()),
                new OfferContractor(
                        rs.getLong(OfferColumn.CONTRACTOR_ID.getColumn()),
                        rs.getString(AccountColumn.FIRST_NAME.getColumn()),
                        rs.getString(AccountColumn.LAST_NAME.getColumn())
                ),
                rs.getLong(OfferColumn.PRICE_MINOR.getColumn()),
                rs.getObject(OfferColumn.PROPOSED_START.getColumn(), OffsetDateTime.class).toInstant(),
                rs.getObject(OfferColumn.ESTIMATED_DURATION_MINUTES.getColumn(), Integer.class),
                rs.getString(OfferColumn.MESSAGE.getColumn()),
                OfferStatus.valueOf(rs.getString(OfferColumn.STATUS.getColumn())),
                rs.getObject(OfferColumn.SUBMITTED_AT.getColumn(), OffsetDateTime.class).toInstant(),
                toInstant(rs.getObject(OfferColumn.DECIDED_AT.getColumn(), OffsetDateTime.class)),
                toDecisionChannel(rs.getString(OfferColumn.DECIDED_VIA.getColumn()))
        );
    }
}
