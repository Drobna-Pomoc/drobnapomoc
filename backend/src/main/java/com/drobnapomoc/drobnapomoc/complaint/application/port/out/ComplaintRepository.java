package com.drobnapomoc.drobnapomoc.complaint.application.port.out;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import com.drobnapomoc.drobnapomoc.complaint.domain.NewComplaint;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.Page;
import com.drobnapomoc.drobnapomoc.shared.domain.pagination.PageRequest;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.Optional;

public interface ComplaintRepository {

    Complaint create(NewComplaint complaint);

    Optional<Complaint> findById(long id);

    Optional<Complaint> findActiveByRequestAndCreator(long serviceRequestId, long creatorId);

    Optional<Complaint> findByAssignmentAndContractor(long assignmentId, long contractorId);

    Page<Complaint> findAll(@Nullable ComplaintStatus status, PageRequest page);

    boolean startReview(long id, long handledBy);

    boolean close(long id, long handledBy, ComplaintDecision decision, String decisionNote, Instant closedAt);
}
