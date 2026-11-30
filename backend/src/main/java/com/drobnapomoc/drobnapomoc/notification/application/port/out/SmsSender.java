package com.drobnapomoc.drobnapomoc.notification.application.port.out;

public interface SmsSender {

    SmsSendResult send(String phone, String body);
}
