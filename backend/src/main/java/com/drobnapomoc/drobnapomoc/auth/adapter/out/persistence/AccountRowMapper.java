package com.drobnapomoc.drobnapomoc.auth.adapter.out.persistence;

import com.drobnapomoc.drobnapomoc.auth.domain.Account;
import com.drobnapomoc.drobnapomoc.auth.domain.AccountStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.AccountRole;
import com.drobnapomoc.drobnapomoc.shared.persistence.AccountColumn;
import jakarta.annotation.Nullable;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Component
class AccountRowMapper implements RowMapper<Account> {

    private static final String ROLES_ALIAS = "roles";

    @Override
    public Account mapRow(final ResultSet rs, final int rowNum) throws SQLException {
        return new Account(
                rs.getLong(AccountColumn.ID.getColumn()),
                rs.getString(AccountColumn.EMAIL.getColumn()),
                rs.getString(AccountColumn.PASSWORD_HASH.getColumn()),
                rs.getString(AccountColumn.FIRST_NAME.getColumn()),
                rs.getString(AccountColumn.LAST_NAME.getColumn()),
                rs.getString(AccountColumn.PHONE.getColumn()),
                AccountStatus.valueOf(rs.getString(AccountColumn.STATUS.getColumn())),
                mapRoles(rs),
                getInstant(rs, AccountColumn.CREATED_AT.getColumn()),
                getInstant(rs, AccountColumn.ANONYMIZED_AT.getColumn())
        );
    }

    private Set<AccountRole> mapRoles(final ResultSet rs) throws SQLException {
        final var sqlArray = rs.getArray(ROLES_ALIAS);
        if (sqlArray == null) {
            return Set.of();
        }
        try {
            final var rawRoles = (String[]) sqlArray.getArray();
            return Arrays.stream(rawRoles)
                    .map(AccountRole::valueOf)
                    .collect(Collectors.toUnmodifiableSet());
        } finally {
            sqlArray.free();
        }
    }

    @Nullable
    private static Instant getInstant(final ResultSet rs, final String column) throws SQLException {
        final var dateTime = rs.getObject(column, OffsetDateTime.class);
        return dateTime != null ? dateTime.toInstant() : null;
    }
}
