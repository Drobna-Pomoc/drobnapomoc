package com.drobnapomoc.drobnapomoc.notification.application;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Objects;

/**
 * @param linkBaseUrl frontend address that link tokens are appended to ({@code {linkBaseUrl}/l/{token}})
 */
@ConfigurationProperties("drobnapomoc.notification")
public record NotificationProperties(String linkBaseUrl) {

    public NotificationProperties {
        Objects.requireNonNull(linkBaseUrl, "LinkBaseUrl cannot be null");
    }
}
