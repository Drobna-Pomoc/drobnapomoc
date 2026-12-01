package com.drobnapomoc.drobnapomoc.assignment.domain.exception;

public class AssignmentStateConflictException extends RuntimeException {

    public static final String START_NOT_ALLOWED =
            "Wizytę można rozpocząć tylko w przypisaniu, które nie zostało jeszcze rozpoczęte ani zakończone.";
    public static final String FINISH_NOT_ALLOWED =
            "Zakończenie pracy można zgłosić raz, przed potwierdzeniem jej wykonania.";
    public static final String WORK_CONFIRMATION_NOT_ALLOWED =
            "Potwierdzenie wykonania pracy zostało już udzielone albo przypisanie jest anulowane.";
    public static final String QUALITY_CONFIRMATION_NOT_ALLOWED =
            "Jakość można potwierdzić tylko raz, po potwierdzeniu wykonania pracy.";
    public static final String CANCEL_NOT_ALLOWED = "Tego przypisania nie można już anulować.";

    private final String userMessage;

    public AssignmentStateConflictException(final String message) {
        super(message);
        this.userMessage = message;
    }

    public String userMessage() {
        return userMessage;
    }
}
