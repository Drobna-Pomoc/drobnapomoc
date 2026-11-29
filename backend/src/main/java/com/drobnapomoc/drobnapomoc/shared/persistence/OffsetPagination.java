package com.drobnapomoc.drobnapomoc.shared.persistence;

import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.util.List;

/** Runs a filtered query as one page ({@code LIMIT/OFFSET}) plus a {@code COUNT(*)} of all matching rows. */
public final class OffsetPagination {

    private OffsetPagination() {
    }

    /** {@code WHERE a AND b } or an empty string. */
    public static String where(final List<String> conditions) {
        return conditions.isEmpty() ? "" : "WHERE " + String.join(" AND ", conditions) + " ";
    }

    /**
     * @param filteredSelect {@code SELECT ... FROM ... WHERE ...} without {@code ORDER BY}
     * @param params         the filter parameters used in {@code filteredSelect}; the page limit and offset are added to it
     */
    public static <T> Page<T> fetch(
            final JdbcClient jdbcClient,
            final String filteredSelect,
            final String orderBy,
            final MapSqlParameterSource params,
            final RowMapper<T> rowMapper,
            final PageRequest page
    ) {
        params.addValue("pageLimit", page.size()).addValue("pageOffset", page.offset());
        final long total = jdbcClient.sql("SELECT COUNT(*) FROM (" + filteredSelect + ") AS filtered")
                .paramSource(params)
                .query(Long.class)
                .single();
        final var items = jdbcClient.sql(filteredSelect + " " + orderBy + " LIMIT :pageLimit OFFSET :pageOffset")
                .paramSource(params)
                .query(rowMapper)
                .list();
        return Page.of(items, page, total);
    }
}
