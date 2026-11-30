package com.drobnapomoc.drobnapomoc.notification.application.port.out;

import java.util.Objects;

public record SmsSendResult(String providerMessageId) {

    public SmsSendResult {
        Objects.requireNonNull(providerMessageId, "ProviderMessageId cannot be null");
    }
}
