package com.drobnapomoc.drobnapomoc.complaint.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ContractorComplaintsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintRest;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetMyAssignmentComplaintUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ContractorComplaintsApiDelegateImpl implements ContractorComplaintsApiDelegate {

    private final GetMyAssignmentComplaintUseCase getForMyAssignmentUseCase;
    private final ComplaintWebMapper mapper;

    @Override
    public ResponseEntity<ComplaintRest> getMyAssignmentComplaint(
            final Long assignmentId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getForMyAssignmentUseCase.getForMyAssignment(assignmentId)));
    }
}
