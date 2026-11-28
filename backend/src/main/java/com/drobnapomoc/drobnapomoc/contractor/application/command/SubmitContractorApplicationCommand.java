package com.drobnapomoc.drobnapomoc.contractor.application.command;

import org.jspecify.annotations.Nullable;

public record SubmitContractorApplicationCommand(
        @Nullable String bio,
        @Nullable String applicationNote
) {
}
