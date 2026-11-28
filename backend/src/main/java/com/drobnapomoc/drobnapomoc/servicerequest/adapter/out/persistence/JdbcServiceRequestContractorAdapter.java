package com.drobnapomoc.drobnapomoc.servicerequest.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.servicerequest.application.port.out.ServiceRequestContractorPort;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
class JdbcServiceRequestContractorAdapter implements ServiceRequestContractorPort {

    private static final String IS_APPROVED_SQL =
            "SELECT EXISTS(SELECT 1 FROM contractor_profile WHERE account_id = :contractorId AND verification_status = 'APPROVED')";

    private final JdbcClient jdbcClient;

    @Override
    public boolean isApproved(final long contractorId) {
        return jdbcClient.sql(IS_APPROVED_SQL)
                .param("contractorId", contractorId)
                .query(Boolean.class)
                .single();
    }
}
