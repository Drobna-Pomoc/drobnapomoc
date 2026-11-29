package com.drobnapomoc.drobnapomoc.shared.domain.pagination;

import java.util.List;
import java.util.function.Function;

public record Page<T>(List<T> items, int number, int size, long totalElements) {

    public Page {
        items = List.copyOf(items);
    }

    public static <T> Page<T> of(final List<T> items, final PageRequest request, final long totalElements) {
        return new Page<>(items, request.page(), request.size(), totalElements);
    }

    public int totalPages() {
        return (int) ((totalElements + size - 1) / size);
    }

    public <R> Page<R> map(final Function<T, R> mapper) {
        return new Page<>(items.stream().map(mapper).toList(), number, size, totalElements);
    }
}
