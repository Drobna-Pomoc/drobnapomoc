package com.drobnapomoc.drobnapomoc.complaint.application.port.in;

import com.drobnapomoc.drobnapomoc.complaint.domain.Complaint;
import com.drobnapomoc.drobnapomoc.complaint.domain.ComplaintStatus;
import org.jspecify.annotations.Nullable;

import java.util.List;

public interface ListAllComplaintsUseCase {

    List<Complaint> listAll(@Nullable ComplaintStatus status);
}
