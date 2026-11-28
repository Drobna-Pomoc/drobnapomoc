package com.drobnapomoc.drobnapomoc.contractor.adapter.out.persistence;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;

@Component
class ContractorSelectionRowMapper implements RowMapper<ContractorSelectionRow> {

    @Override
    public ContractorSelectionRow mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new ContractorSelectionRow(
                rs.getLong("contractor_id"),
                rs.getLong("item_id")
        );
    }
}
