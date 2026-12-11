package com.drobnapomoc.drobnapomoc.assignment.domain;

/**
 * Constant names must stay 1:1 in sync with the {@code AssignmentStatus} schema in {@code api/assignments.yaml}
 * and the PostgreSQL {@code assignment_status} enum in {@code V3__create_assignment.sql}.
 */
public enum AssignmentStatus {
    ASSIGNED,
    IN_PROGRESS,
    WORK_CONFIRMED,
    UNDER_REVIEW,
    COMPLETED,
    DISPUTED,
    RESOLVED,
    CANCELLED
}
