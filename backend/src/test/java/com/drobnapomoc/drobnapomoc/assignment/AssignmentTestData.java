package com.drobnapomoc.drobnapomoc.assignment;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentClient;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentContractor;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import org.jspecify.annotations.Nullable;

import java.time.Instant;

public final class AssignmentTestData {

    public static final long ASSIGNMENT_ID = 256L;
    public static final long REQUEST_ID = 1024L;
    public static final long OFFER_ID = 512L;
    public static final long CONTRACTOR_ID = 42L;
    public static final long CATEGORY_ID = 1L;
    public static final long PRICE_MINOR = 15000L;
    public static final String VISIT_CODE = "4821";
    public static final String CANCEL_REASON = "Senior zrezygnował z usługi.";
    public static final Instant SCHEDULED_START = Instant.parse("2026-12-02T09:00:00Z");
    public static final Instant CREATED_AT = Instant.parse("2026-11-28T12:00:00Z");
    public static final Instant EVENT_AT = Instant.parse("2026-12-02T11:00:00Z");

    private AssignmentTestData() {
    }

    public static AssignmentClient client() {
        return new AssignmentClient("Janina", "Nowak", "+48600123456", "ul. Lipowa", "12A", "5", "20-001", 1L);
    }

    public static AssignmentContractor contractor() {
        return new AssignmentContractor(CONTRACTOR_ID, "Czesław", "Fachowiec", "+48600000003");
    }

    public static Assignment finishedAssignment(final AssignmentStatus status) {
        final var base = assignment(status);
        return new Assignment(
                base.id(), base.status(), base.serviceRequestId(), base.offerId(), base.categoryId(),
                base.description(), base.preferredFrom(), base.preferredTo(), base.client(), base.contractor(),
                base.scheduledStart(), base.priceMinor(), base.visitCode(), base.startedAt(), EVENT_AT,
                base.workDone(), base.workDoneAt(), base.workDoneVia(), base.qualityOk(), base.qualityAt(),
                base.qualityVia(), base.cancelledAt(), base.cancelReason(), base.createdAt()
        );
    }

    public static Assignment assignment(final AssignmentStatus status) {
        final var started = status == AssignmentStatus.IN_PROGRESS ? EVENT_AT : null;
        final @Nullable Boolean workDone = switch (status) {
            case WORK_CONFIRMED, COMPLETED, DISPUTED -> true;
            case UNDER_REVIEW -> false;
            default -> null;
        };
        final @Nullable Boolean qualityOk = switch (status) {
            case COMPLETED -> true;
            case DISPUTED -> false;
            default -> null;
        };
        final var cancelled = status == AssignmentStatus.CANCELLED;
        return new Assignment(
                ASSIGNMENT_ID, status, REQUEST_ID, OFFER_ID, CATEGORY_ID, "Cieknie kran w kuchni.",
                null, null, client(), contractor(), SCHEDULED_START, PRICE_MINOR, VISIT_CODE, started, null,
                workDone, workDone != null ? EVENT_AT : null, workDone != null ? DecisionChannel.APP : null,
                qualityOk, qualityOk != null ? EVENT_AT : null, qualityOk != null ? DecisionChannel.APP : null,
                cancelled ? EVENT_AT : null, cancelled ? CANCEL_REASON : null, CREATED_AT
        );
    }
}
