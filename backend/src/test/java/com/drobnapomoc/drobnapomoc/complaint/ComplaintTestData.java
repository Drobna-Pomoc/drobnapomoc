package com.drobnapomoc.drobnapomoc.complaint;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;

import java.time.Instant;

public final class ComplaintTestData {

    public static final long COMPLAINT_ID = 128L;
    public static final long ASSIGNMENT_ID = 512L;
    public static final long REQUEST_ID = 1024L;
    public static final long CONTRACTOR_ID = 42L;
    public static final long OPENED_BY = 10L;
    public static final long HANDLED_BY = 6L;
    public static final String DESCRIPTION = "Kran nadal kapie po wymianie uszczelki, pod zlewem zbiera się woda.";
    public static final String DECISION_NOTE =
            "Po rozmowie z obiema stronami i analizie zdjęć potwierdzono nieszczelność połączenia; reklamacja uznana.";
    public static final Instant OPENED_AT = Instant.parse("2026-12-02T09:05:00Z");
    public static final Instant CLOSED_AT = Instant.parse("2026-12-02T14:30:00Z");

    private ComplaintTestData() {
    }

    public static Complaint complaint(final ComplaintStatus status) {
        return switch (status) {
            case OPEN -> new Complaint(
                    COMPLAINT_ID, ASSIGNMENT_ID, REQUEST_ID, CONTRACTOR_ID,
                    ComplaintStatus.OPEN, DESCRIPTION, OPENED_BY,
                    null, null, null, OPENED_AT, null
            );
            case IN_REVIEW -> new Complaint(
                    COMPLAINT_ID, ASSIGNMENT_ID, REQUEST_ID, CONTRACTOR_ID,
                    ComplaintStatus.IN_REVIEW, DESCRIPTION, OPENED_BY,
                    HANDLED_BY, null, null, OPENED_AT, null
            );
            case CLOSED -> new Complaint(
                    COMPLAINT_ID, ASSIGNMENT_ID, REQUEST_ID, CONTRACTOR_ID,
                    ComplaintStatus.CLOSED, DESCRIPTION, OPENED_BY,
                    HANDLED_BY, ComplaintDecision.UPHELD, DECISION_NOTE, OPENED_AT, CLOSED_AT
            );
        };
    }
}
