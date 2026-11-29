CREATE TYPE sms_kind AS ENUM (
    'TRACKING_LINK',
    'OFFERS_LINK',
    'VISIT_CODE',
    'WORK_CONFIRMATION_LINK',
    'QUALITY_CONFIRMATION_LINK',
    'COMPLAINT_UPDATE'
);

CREATE TYPE sms_status AS ENUM (
    'QUEUED',
    'SENT',
    'DELIVERED',
    'FAILED'
);

CREATE TABLE sms_message (
    id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind                 sms_kind NOT NULL,
    phone                text NOT NULL,
    body                 text NOT NULL,
    status               sms_status NOT NULL DEFAULT 'QUEUED',
    provider_message_id  text,
    request_id           bigint REFERENCES service_request (id),
    attempts             integer NOT NULL DEFAULT 0,
    next_attempt_at      timestamptz DEFAULT now(),
    last_error           text,
    created_at           timestamptz NOT NULL DEFAULT now(),
    sent_at              timestamptz,
    delivered_at         timestamptz,
    CONSTRAINT sms_message_body_not_blank_chk
        CHECK (btrim(body) <> ''),
    CONSTRAINT sms_message_attempts_chk
        CHECK (attempts >= 0),
    CONSTRAINT sms_message_sent_consistency_chk
        CHECK ((status IN ('SENT', 'DELIVERED')) = (sent_at IS NOT NULL)),
    CONSTRAINT sms_message_delivered_consistency_chk
        CHECK ((status = 'DELIVERED') = (delivered_at IS NOT NULL)),
    CONSTRAINT sms_message_failed_consistency_chk
        CHECK (status <> 'FAILED' OR last_error IS NOT NULL)
);

CREATE INDEX sms_message_request_idx ON sms_message (request_id);
