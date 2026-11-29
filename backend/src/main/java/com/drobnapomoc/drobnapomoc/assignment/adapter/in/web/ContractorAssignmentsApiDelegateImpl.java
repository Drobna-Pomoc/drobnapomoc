package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ContractorAssignmentsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentListRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.CancelAssignmentInputRest;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.FinishMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListMyAssignmentsUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.StartMyAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.shared.web.Pagination;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
public class ContractorAssignmentsApiDelegateImpl implements ContractorAssignmentsApiDelegate {

    private final ListMyAssignmentsUseCase listMyUseCase;
    private final GetMyAssignmentUseCase getMyUseCase;
    private final StartMyAssignmentUseCase startUseCase;
    private final FinishMyAssignmentUseCase finishUseCase;
    private final CancelMyAssignmentUseCase cancelUseCase;
    private final AssignmentWebMapper mapper;

    @Override
    public ResponseEntity<AssignmentListRest> listMyAssignments(
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var result = listMyUseCase.listMine(Pagination.request(page, size));
        return ResponseEntity.ok(new AssignmentListRest(mapper.toRestAssignments(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<AssignmentRest> getMyAssignment(
            final Long assignmentId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getMyUseCase.getMine(assignmentId)));
    }

    @Override
    public ResponseEntity<AssignmentRest> startMyAssignment(
            final Long assignmentId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(startUseCase.start(assignmentId)));
    }

    @Override
    public ResponseEntity<AssignmentRest> finishMyAssignment(
            final Long assignmentId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(finishUseCase.finish(assignmentId)));
    }

    @Override
    public ResponseEntity<AssignmentRest> cancelMyAssignment(
            final Long assignmentId,
            final CancelAssignmentInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane anulowania nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(cancelUseCase.cancelMine(assignmentId, input.getReason())));
    }
}
