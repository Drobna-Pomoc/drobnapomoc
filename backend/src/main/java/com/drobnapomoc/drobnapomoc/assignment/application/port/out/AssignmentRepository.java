package com.drobnapomoc.drobnapomoc.assignment.application.port.out;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.assignment.domain.NewAssignment;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface AssignmentRepository {

    Assignment create(NewAssignment assignment);

    Optional<Assignment> findById(long id);

    Optional<Assignment> findByIdAndContractor(long id, long contractorId);

    Optional<Assignment> findActiveByRequestAndCreator(long serviceRequestId, long creatorId);

    List<Assignment> findByContractor(long contractorId);

    List<Assignment> findAll(@Nullable AssignmentStatus status);

    boolean markStarted(long id, Instant now);

    boolean confirmWork(long id, boolean workDone, Instant now, DecisionChannel via);

    boolean confirmQuality(long id, boolean qualityOk, Instant now, DecisionChannel via);

    boolean cancel(long id, Set<AssignmentStatus> from, long cancelledBy, String reason, Instant now);
}
