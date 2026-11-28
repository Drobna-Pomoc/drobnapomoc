package com.drobnapomoc.drobnapomoc.dictionary.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum CityColumn {
    ID("id"),
    NAME("name");

    private final String column;
}
