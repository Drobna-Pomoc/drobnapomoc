package com.drobnapomoc.drobnapomoc.shared.web;

import com.drobnapomoc.drobnapomoc.api.model.PageInfoRest;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.jspecify.annotations.Nullable;

import java.util.Objects;

/** Converts the {@code page}/{@code size} query parameters and the {@code page} metadata of list responses. */
public final class Pagination {

    private Pagination() {
    }

    public static PageRequest request(final @Nullable Integer page, final @Nullable Integer size) {
        return new PageRequest(
                Objects.requireNonNullElse(page, 0),
                Objects.requireNonNullElse(size, PageRequest.DEFAULT_SIZE)
        );
    }

    public static PageInfoRest pageInfo(final Page<?> page) {
        return new PageInfoRest(page.number(), page.size(), page.totalElements(), page.totalPages());
    }
}
