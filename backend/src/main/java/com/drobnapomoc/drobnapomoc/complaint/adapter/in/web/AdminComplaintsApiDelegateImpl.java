package com.drobnapomoc.drobnapomoc.complaint.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminComplaintsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.CloseComplaintInputRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintListRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintStatusRest;
import com.drobnapomoc.drobnapomoc.complaint.application.command.CloseComplaintCommand;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.CloseComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetComplaintUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.ListAllComplaintsUseCase;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.StartComplaintReviewUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
public class AdminComplaintsApiDelegateImpl implements AdminComplaintsApiDelegate {

    private final ListAllComplaintsUseCase listAllUseCase;
    private final CurrentUser currentUser;
    private final GetComplaintUseCase getUseCase;
    private final StartComplaintReviewUseCase startReviewUseCase;
    private final CloseComplaintUseCase closeUseCase;
    private final ComplaintWebMapper mapper;

    @Override
    public ResponseEntity<ComplaintListRest> listAllComplaints(
            final @Nullable ComplaintStatusRest status,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var result = listAllUseCase.listAll(mapper.toDomain(status), Pagination.request(page, size));
        return ResponseEntity.ok(new ComplaintListRest(mapper.toRestComplaints(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<ComplaintRest> getComplaint(
            final Long complaintId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getUseCase.get(complaintId)));
    }

    @Override
    public ResponseEntity<ComplaintRest> startComplaintReview(
            final Long complaintId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(startReviewUseCase.startReview(currentUser.id(), complaintId)));
    }

    @Override
    public ResponseEntity<ComplaintRest> closeComplaint(
            final Long complaintId,
            final CloseComplaintInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane zamknięcia reklamacji nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(closeUseCase.close(currentUser.id(), new CloseComplaintCommand(
                complaintId,
                mapper.toDomain(input.getDecision()),
                input.getDecisionNote()
        ))));
    }
}
