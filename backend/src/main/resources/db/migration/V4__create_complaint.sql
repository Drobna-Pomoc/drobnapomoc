CREATE TYPE complaint_status AS ENUM (
    'OPEN',
    'IN_REVIEW',
    'CLOSED'
);

CREATE TYPE complaint_decision AS ENUM (
    'UPHELD',
    'REJECTED'
);

CREATE TABLE complaint (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    assignment_id  bigint NOT NULL REFERENCES assignment (id),
    status         complaint_status NOT NULL DEFAULT 'OPEN',
    description    text NOT NULL,
    opened_by      bigint REFERENCES account (id),
    handled_by     bigint REFERENCES account (id),
    decision       complaint_decision,
    decision_note  text,
    opened_at      timestamptz NOT NULL DEFAULT now(),
    closed_at      timestamptz,
    CONSTRAINT complaint_assignment_uq
        UNIQUE (assignment_id),
    CONSTRAINT complaint_description_not_blank_chk
        CHECK (btrim(description) <> ''),
    CONSTRAINT complaint_open_consistency_chk
        CHECK (status <> 'OPEN'
            OR (handled_by IS NULL AND decision IS NULL AND decision_note IS NULL AND closed_at IS NULL)),
    CONSTRAINT complaint_in_review_consistency_chk
        CHECK (status <> 'IN_REVIEW'
            OR (handled_by IS NOT NULL AND decision IS NULL AND decision_note IS NULL AND closed_at IS NULL)),
    CONSTRAINT complaint_closed_consistency_chk
        CHECK (status <> 'CLOSED'
            OR (handled_by IS NOT NULL AND decision IS NOT NULL AND decision_note IS NOT NULL AND closed_at IS NOT NULL))
);

CREATE INDEX complaint_status_opened_idx ON complaint (status, opened_at DESC, id DESC);
CREATE INDEX complaint_opened_idx ON complaint (opened_at DESC, id DESC);
CREATE INDEX complaint_opened_by_idx ON complaint (opened_by);
CREATE INDEX complaint_handled_by_idx ON complaint (handled_by);
