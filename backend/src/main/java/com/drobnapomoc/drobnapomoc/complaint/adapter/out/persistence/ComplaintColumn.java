package com.drobnapomoc.drobnapomoc.complaint.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum ComplaintColumn {
    ID("id"),
    ASSIGNMENT_ID("assignment_id"),
    REQUEST_ID("request_id"),
    CONTRACTOR_ID("contractor_id"),
    STATUS("status"),
    DESCRIPTION("description"),
    OPENED_BY("opened_by"),
    HANDLED_BY("handled_by"),
    DECISION("decision"),
    DECISION_NOTE("decision_note"),
    OPENED_AT("opened_at"),
    CLOSED_AT("closed_at");

    private final String column;
}
