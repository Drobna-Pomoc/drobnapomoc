package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AdminAssignmentsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentListRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.CancelAssignmentInputRest;
import com.drobnapomoc.drobnapomoc.api.model.QualityConfirmationInputRest;
import com.drobnapomoc.drobnapomoc.api.model.WorkConfirmationInputRest;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminCancelAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmQualityUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.AdminConfirmWorkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ListAllAssignmentsUseCase;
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
public class AdminAssignmentsApiDelegateImpl implements AdminAssignmentsApiDelegate {

    private final ListAllAssignmentsUseCase listAllUseCase;
    private final CurrentUser currentUser;
    private final GetAssignmentUseCase getUseCase;
    private final AdminConfirmWorkUseCase confirmWorkUseCase;
    private final AdminConfirmQualityUseCase confirmQualityUseCase;
    private final AdminCancelAssignmentUseCase cancelUseCase;
    private final AssignmentWebMapper mapper;

    @Override
    public ResponseEntity<AssignmentListRest> listAllAssignments(
            final @Nullable AssignmentStatusRest status,
            final @Nullable Integer page,
            final @Nullable Integer size,
            final HttpServletRequest servletRequest
    ) {
        final var result = listAllUseCase.listAll(mapper.toDomain(status), Pagination.request(page, size));
        return ResponseEntity.ok(new AssignmentListRest(mapper.toRestAssignments(result.items())).page(Pagination.pageInfo(result)));
    }

    @Override
    public ResponseEntity<AssignmentRest> getAssignment(
            final Long assignmentId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getUseCase.get(assignmentId)));
    }

    @Override
    public ResponseEntity<AssignmentRest> adminConfirmWork(
            final Long assignmentId,
            final WorkConfirmationInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane potwierdzenia nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(confirmWorkUseCase.adminConfirmWork(assignmentId, input.getWorkDone())));
    }

    @Override
    public ResponseEntity<AssignmentRest> adminConfirmQuality(
            final Long assignmentId,
            final QualityConfirmationInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane potwierdzenia nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(confirmQualityUseCase.adminConfirmQuality(
                currentUser.id(), assignmentId, input.getQualityOk(), input.getComplaintDescription())));
    }

    @Override
    public ResponseEntity<AssignmentRest> adminCancelAssignment(
            final Long assignmentId,
            final CancelAssignmentInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane anulowania nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(cancelUseCase.adminCancel(currentUser.id(), assignmentId, input.getReason())));
    }
}
