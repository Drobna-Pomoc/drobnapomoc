package com.drobnapomoc.drobnapomoc.complaint.adapter.in.web;

import com.drobnapomoc.drobnapomoc.api.model.ComplaintDecisionRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintRest;
import com.drobnapomoc.drobnapomoc.api.model.ComplaintStatusRest;
import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintDecision;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import com.drobnapomoc.drobnapomoc.shared.mapping.MappingTool;
import org.jspecify.annotations.Nullable;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = MappingTool.class)
public interface ComplaintWebMapper {

    ComplaintRest toRest(Complaint complaint);

    ComplaintStatusRest toRest(ComplaintStatus status);

    @Nullable
    ComplaintDecisionRest toRest(@Nullable ComplaintDecision decision);

    @Nullable
    ComplaintStatus toDomain(@Nullable ComplaintStatusRest status);

    ComplaintDecision toDomain(ComplaintDecisionRest decision);

    List<ComplaintRest> toRestComplaints(List<Complaint> complaints);
}
