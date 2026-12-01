package com.drobnapomoc.drobnapomoc.assignment.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.AssignmentContractorRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.AssignmentStatusRest;
import com.drobnapomoc.drobnapomoc.api.model.DecisionChannelRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkAssignmentContractorRest;
import com.drobnapomoc.drobnapomoc.api.model.LinkAssignmentRest;
import com.drobnapomoc.drobnapomoc.api.model.ServiceRequestClientRest;
import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentClient;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentContractor;
import com.drobnapomoc.drobnapomoc.assignment.domain.AssignmentStatus;
import com.drobnapomoc.drobnapomoc.shared.domain.DecisionChannel;
import com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool;
import org.jspecify.annotations.Nullable;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = MappingTool.class)
public interface AssignmentWebMapper {

    AssignmentRest toRest(Assignment assignment);

    @Nullable
    ServiceRequestClientRest toRest(@Nullable AssignmentClient client);

    AssignmentContractorRest toRest(AssignmentContractor contractor);

    AssignmentStatusRest toRest(AssignmentStatus status);

    @Nullable
    DecisionChannelRest toRest(@Nullable DecisionChannel channel);

    @Nullable
    AssignmentStatus toDomain(@Nullable AssignmentStatusRest status);

    List<AssignmentRest> toRestAssignments(List<Assignment> assignments);

    LinkAssignmentRest toLinkRest(Assignment assignment);

    LinkAssignmentContractorRest toLinkRest(AssignmentContractor contractor);
}
