package com.drobnapomoc.drobnapomoc.assignment.application.port.in;

import com.drobnapomoc.drobnapomoc.assignment.domain.Assignment;
import org.jspecify.annotations.Nullable;

public interface ConfirmQualityThroughLinkUseCase {

    Assignment confirmQualityThroughLink(String token, boolean qualityOk, @Nullable String complaintDescription);
}
