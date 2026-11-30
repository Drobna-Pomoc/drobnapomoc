package com.drobnapomoc.drobnapomoc.notification.application;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Objects;

@ConfigurationProperties("drobnapomoc.notification")
public record NotificationProperties(String linkBaseUrl) {

    public NotificationProperties {
        Objects.requireNonNull(linkBaseUrl, "LinkBaseUrl cannot be null");
    }
}
