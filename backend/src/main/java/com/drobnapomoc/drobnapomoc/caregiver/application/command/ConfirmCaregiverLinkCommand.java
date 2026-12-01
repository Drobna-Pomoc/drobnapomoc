package com.drobnapomoc.drobnapomoc.caregiver.application.command;

import com.drobnapomoc.drobnapomoc.caregiver.domain.ConsentSource;
import org.jspecify.annotations.Nullable;

import java.util.Objects;

public record ConfirmCaregiverLinkCommand(
        long linkId,
        ConsentSource source,
        @Nullable Long recordedBy
) {

    public ConfirmCaregiverLinkCommand {
        Objects.requireNonNull(source, "Source cannot be null");
        if (source == ConsentSource.PHONE && recordedBy == null) {
            throw new IllegalArgumentException("Phone consent requires recordedBy");
        }
    }
}
