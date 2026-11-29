package com.drobnapomoc.drobnapomoc.notification.application.port.out;

/** The SMS gateway (SuperVoIP later). Throws on failure. */
public interface SmsSender {

    SmsSendResult send(String phone, String body);
}
