package com.drobnapomoc.drobnapomoc.contractor.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.contractor.domain.AdminContractorProfile;
import com.drobnapomoc.drobnapomoc.contractor.domain.ContractorAccount;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;

@Component
@RequiredArgsConstructor
class AdminContractorProfileRowMapper implements RowMapper<AdminContractorProfile> {

    private final ContractorProfileRowMapper contractorProfileRowMapper;

    @Override
    public AdminContractorProfile mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        final var account = new ContractorAccount(
                rs.getLong("account_id"),
                rs.getString("email"),
                rs.getString("first_name"),
                rs.getString("last_name"),
                rs.getString("phone")
        );
        return new AdminContractorProfile(account, contractorProfileRowMapper.mapRow(rs, rowNum));
    }
}
