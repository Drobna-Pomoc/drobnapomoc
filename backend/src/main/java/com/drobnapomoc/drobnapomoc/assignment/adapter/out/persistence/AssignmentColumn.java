package com.drobnapomoc.drobnapomoc.assignment.adapter.out.persistence;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
enum AssignmentColumn {
    ID("id"),
    REQUEST_ID("request_id"),
    OFFER_ID("offer_id"),
    CONTRACTOR_ID("contractor_id"),
    SCHEDULED_START("scheduled_start"),
    PRICE_MINOR("price_minor"),
    VISIT_CODE("visit_code"),
    STATUS("status"),
    STARTED_AT("started_at"),
    FINISHED_AT("finished_at"),
    WORK_DONE("work_done"),
    WORK_DONE_AT("work_done_at"),
    WORK_DONE_VIA("work_done_via"),
    QUALITY_OK("quality_ok"),
    QUALITY_AT("quality_at"),
    QUALITY_VIA("quality_via"),
    CANCELLED_AT("cancelled_at"),
    CANCELLED_BY("cancelled_by"),
    CANCEL_REASON("cancel_reason"),
    CREATED_AT("created_at"),
    CONTRACTOR_FIRST_NAME("contractor_first_name"),
    CONTRACTOR_LAST_NAME("contractor_last_name"),
    CONTRACTOR_PHONE("contractor_phone");

    private final String column;
}
