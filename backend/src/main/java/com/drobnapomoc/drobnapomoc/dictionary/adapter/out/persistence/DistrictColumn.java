package com.drobnapomoc.drobnapomoc.dictionary.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum DistrictColumn {
    ID("id"),
    CITY_ID("city_id"),
    NAME("name");

    private final String column;
}
