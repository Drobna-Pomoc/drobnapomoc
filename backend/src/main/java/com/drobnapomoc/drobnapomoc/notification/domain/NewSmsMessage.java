package com.drobnapomoc.drobnapomoc.notification.domain;

import org.jspecify.annotations.Nullable;

import java.util.Objects;

public record NewSmsMessage(
        SmsKind kind,
        String phone,
        String body,
        @Nullable Long serviceRequestId,
        @Nullable Long caregiverLinkId
) {

    public NewSmsMessage {
        Objects.requireNonNull(kind, "Kind cannot be null");
        Objects.requireNonNull(phone, "Phone cannot be null");
        Objects.requireNonNull(body, "Body cannot be null");
    }

    public static NewSmsMessage forRequest(
            final SmsKind kind,
            final String phone,
            final String body,
            final long serviceRequestId
    ) {
        return new NewSmsMessage(kind, phone, body, serviceRequestId, null);
    }

    public static NewSmsMessage forCaregiverLink(
            final SmsKind kind,
            final String phone,
            final String body,
            final long caregiverLinkId
    ) {
        return new NewSmsMessage(kind, phone, body, null, caregiverLinkId);
    }
}
