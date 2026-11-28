package com.drobnapomoc.drobnapomoc.dictionary.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum ServiceCategoryColumn {
    ID("id"),
    NAME("name"),
    ACTIVE("active");

    private final String column;
}
