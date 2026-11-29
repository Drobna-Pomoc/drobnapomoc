CREATE TYPE token_purpose AS ENUM (
    'TRACK_REQUEST',
    'REVIEW_OFFERS',
    'CONFIRM_WORK',
    'CONFIRM_QUALITY'
);

CREATE TABLE access_token (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash     text NOT NULL,
    purpose        token_purpose NOT NULL,
    request_id     bigint NOT NULL REFERENCES service_request (id),
    assignment_id  bigint REFERENCES assignment (id),
    expires_at     timestamptz NOT NULL,
    used_at        timestamptz,
    revoked_at     timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT access_token_hash_uq
        UNIQUE (token_hash),
    CONSTRAINT access_token_hash_format_chk
        CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT access_token_assignment_purpose_chk
        CHECK ((purpose IN ('CONFIRM_WORK', 'CONFIRM_QUALITY')) = (assignment_id IS NOT NULL)),
    CONSTRAINT access_token_expires_after_created_chk
        CHECK (expires_at > created_at)
);

CREATE INDEX access_token_request_purpose_idx ON access_token (request_id, purpose);
CREATE INDEX access_token_assignment_idx ON access_token (assignment_id);
