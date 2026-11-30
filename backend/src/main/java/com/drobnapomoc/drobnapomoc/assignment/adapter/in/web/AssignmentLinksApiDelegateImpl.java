package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.AssignmentLinksApiDelegate;
import com.drobnapomoc.drobnapomoc.api.model.LinkAssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.QualityConfirmationInputRest;
import com.drobnapomoc.drobnapomoc.api.model.WorkConfirmationInputRest;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmQualityThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.ConfirmWorkThroughLinkUseCase;
import com.drobnapomoc.drobnapomoc.assignment.application.port.in.GetLinkAssignmentUseCase;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
@RequiredArgsConstructor
public class AssignmentLinksApiDelegateImpl implements AssignmentLinksApiDelegate {

    private final GetLinkAssignmentUseCase getUseCase;
    private final ConfirmWorkThroughLinkUseCase confirmWorkUseCase;
    private final ConfirmQualityThroughLinkUseCase confirmQualityUseCase;
    private final AssignmentWebMapper mapper;

    @Override
    public ResponseEntity<LinkAssignmentRest> getLinkAssignment(
            final String token,
            final HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok(mapper.toLinkRest(getUseCase.getForLink(token)));
    }

    @Override
    public ResponseEntity<LinkAssignmentRest> confirmWorkThroughLink(
            final String token,
            final WorkConfirmationInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane potwierdzenia nie mogą być puste");
        return ResponseEntity.ok(mapper.toLinkRest(confirmWorkUseCase.confirmWorkThroughLink(token, input.getWorkDone())));
    }

    @Override
    public ResponseEntity<LinkAssignmentRest> confirmQualityThroughLink(
            final String token,
            final QualityConfirmationInputRest input,
            final HttpServletRequest servletRequest
    ) {
        Objects.requireNonNull(input, "Dane potwierdzenia nie mogą być puste");
        return ResponseEntity.ok(mapper.toLinkRest(confirmQualityUseCase.confirmQualityThroughLink(
                token, input.getQualityOk(), input.getComplaintDescription())));
    }
}
