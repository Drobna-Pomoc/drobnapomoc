package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AssignmentsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.CancelAssignmentInputRest;
import com.drobnapomoc.drobnapomoc.api.model.QualityConfirmationInputRest;
import com.drobnapomoc.drobnapomoc.api.model.WorkConfirmationInputRest;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.CancelMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmQualityOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmWorkOnMyServiceRequestUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetMyServiceRequestAssignmentUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
public class AssignmentsApiDelegateImpl implements AssignmentsApiDelegate {

    private final GetMyServiceRequestAssignmentUseCase getUseCase;
    private final CurrentUser currentUser;
    private final ConfirmWorkOnMyServiceRequestUseCase confirmWorkUseCase;
    private final ConfirmQualityOnMyServiceRequestUseCase confirmQualityUseCase;
    private final CancelMyServiceRequestAssignmentUseCase cancelUseCase;
    private final AssignmentWebMapper mapper;

    @Override
    public ResponseEntity<AssignmentRest> getMyServiceRequestAssignment(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getUseCase.getForMyServiceRequest(currentUser.id(), serviceRequestId)));
    }

    @Override
    public ResponseEntity<AssignmentRest> confirmWorkOnMyServiceRequest(
            final Long serviceRequestId,
            final WorkConfirmationInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane potwierdzenia nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(
                confirmWorkUseCase.confirmWorkOnMyServiceRequest(currentUser.id(), serviceRequestId, input.getWorkDone())));
    }

    @Override
    public ResponseEntity<AssignmentRest> confirmQualityOnMyServiceRequest(
            final Long serviceRequestId,
            final QualityConfirmationInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane potwierdzenia nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(confirmQualityUseCase.confirmQualityOnMyServiceRequest(
                currentUser.id(), serviceRequestId, input.getQualityOk(), input.getComplaintDescription())));
    }

    @Override
    public ResponseEntity<AssignmentRest> cancelMyServiceRequestAssignment(
            final Long serviceRequestId,
            final CancelAssignmentInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane anulowania nie mogą być puste");
        return ResponseEntity.ok(mapper.toRest(cancelUseCase.cancelForMyServiceRequest(currentUser.id(), serviceRequestId, input.getReason())));
    }
}
