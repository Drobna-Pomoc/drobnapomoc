CREATE TYPE assignment_status AS ENUM (
    'ASSIGNED',
    'IN_PROGRESS',
    'WORK_CONFIRMED',
    'UNDER_REVIEW',
    'COMPLETED',
    'DISPUTED',
    'RESOLVED',
    'CANCELLED'
);

CREATE TABLE assignment (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id       bigint NOT NULL REFERENCES service_request (id),
    offer_id         bigint NOT NULL,
    contractor_id    bigint NOT NULL REFERENCES contractor_profile (account_id),
    scheduled_start  timestamptz NOT NULL,
    price_minor      bigint NOT NULL,
    visit_code       text NOT NULL,
    status           assignment_status NOT NULL DEFAULT 'ASSIGNED',
    started_at       timestamptz,
    finished_at      timestamptz,
    work_done        boolean,
    work_done_at     timestamptz,
    work_done_via    decision_channel,
    quality_ok       boolean,
    quality_at       timestamptz,
    quality_via      decision_channel,
    cancelled_at     timestamptz,
    cancelled_by     bigint REFERENCES account (id),
    cancel_reason    text,
    created_at       timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT assignment_offer_uq
        UNIQUE (offer_id),
    CONSTRAINT assignment_offer_request_fk
        FOREIGN KEY (offer_id, request_id) REFERENCES offer (id, request_id),
    CONSTRAINT assignment_offer_contractor_fk
        FOREIGN KEY (offer_id, contractor_id) REFERENCES offer (id, contractor_id),
    CONSTRAINT assignment_price_positive_chk
        CHECK (price_minor > 0),
    CONSTRAINT assignment_visit_code_format_chk
        CHECK (visit_code ~ '^[0-9]{4}$'),
    CONSTRAINT assignment_work_done_consistency_chk
        CHECK ((work_done IS NULL) = (work_done_at IS NULL) AND (work_done IS NULL) = (work_done_via IS NULL)),
    CONSTRAINT assignment_quality_consistency_chk
        CHECK ((quality_ok IS NULL) = (quality_at IS NULL) AND (quality_ok IS NULL) = (quality_via IS NULL)),
    CONSTRAINT assignment_quality_after_work_done_chk
        CHECK (quality_ok IS NULL OR work_done IS TRUE),
    CONSTRAINT assignment_cancel_consistency_chk
        CHECK ((cancelled_at IS NULL) = (cancelled_by IS NULL) AND (cancelled_at IS NULL) = (cancel_reason IS NULL)),
    CONSTRAINT assignment_cancel_before_work_done_chk
        CHECK (cancelled_at IS NULL OR work_done IS NOT TRUE),
    CONSTRAINT assignment_status_cancelled_chk
        CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL)),
    CONSTRAINT assignment_finished_after_start_chk
        CHECK (finished_at IS NULL OR started_at IS NULL OR finished_at >= started_at),
    CONSTRAINT assignment_status_assigned_chk
        CHECK (status <> 'ASSIGNED' OR (started_at IS NULL AND work_done IS NULL)),
    CONSTRAINT assignment_status_in_progress_chk
        CHECK (status <> 'IN_PROGRESS' OR (started_at IS NOT NULL AND work_done IS NULL)),
    CONSTRAINT assignment_status_work_confirmed_chk
        CHECK (status <> 'WORK_CONFIRMED' OR (work_done IS TRUE AND quality_ok IS NULL)),
    CONSTRAINT assignment_status_under_review_chk
        CHECK (status <> 'UNDER_REVIEW' OR work_done IS FALSE),
    CONSTRAINT assignment_status_completed_chk
        CHECK (status <> 'COMPLETED' OR quality_ok IS NOT NULL),
    CONSTRAINT assignment_status_disputed_chk
        CHECK (status <> 'DISPUTED' OR quality_ok IS FALSE),
    CONSTRAINT assignment_status_resolved_chk
        CHECK (status <> 'RESOLVED' OR quality_ok IS FALSE)
);

CREATE UNIQUE INDEX assignment_one_active_per_request_uq
    ON assignment (request_id)
    WHERE cancelled_at IS NULL;

CREATE INDEX assignment_contractor_created_idx ON assignment (contractor_id, created_at DESC, id DESC);
CREATE INDEX assignment_status_created_idx ON assignment (status, created_at DESC, id DESC);
CREATE INDEX assignment_created_idx ON assignment (created_at DESC, id DESC);
