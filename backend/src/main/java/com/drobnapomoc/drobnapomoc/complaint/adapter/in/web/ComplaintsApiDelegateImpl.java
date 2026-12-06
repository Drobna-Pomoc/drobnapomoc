package com.drobnapomoc.drobnapomoc.complaint.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.ComplaintsApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintRest;
import com.drobnapomoc.drobnapomoc.complaint.application.port.in.GetMyServiceRequestComplaintUseCase;
import com.drobnapomoc.drobnapomoc.shared.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ComplaintsApiDelegateImpl implements ComplaintsApiDelegate {

    private final GetMyServiceRequestComplaintUseCase getForMyServiceRequestUseCase;
    private final CurrentUser currentUser;
    private final ComplaintWebMapper mapper;

    @Override
    public ResponseEntity<ComplaintRest> getMyServiceRequestComplaint(
            final Long serviceRequestId,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toRest(getForMyServiceRequestUseCase.getForMyServiceRequest(currentUser.id(), serviceRequestId)));
    }
}
