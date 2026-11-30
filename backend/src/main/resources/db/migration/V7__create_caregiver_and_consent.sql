CREATE TYPE consent_type AS ENUM (
    'DATA_PROCESSING',
    'CAREGIVER_REPRESENTATION'
);

CREATE TYPE consent_source AS ENUM (
    'ACCOUNT_REGISTRATION',
    'WEB_FORM',
    'MOBILE_APP',
    'PHONE'
);

CREATE TABLE consent (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type            consent_type NOT NULL,
    source          consent_source NOT NULL,
    account_id      bigint REFERENCES account (id),
    client_id       bigint REFERENCES client (id),
    recorded_by     bigint REFERENCES account (id),
    policy_version  text NOT NULL,
    given_at        timestamptz NOT NULL DEFAULT now(),
    withdrawn_at    timestamptz,
    CONSTRAINT consent_subject_chk
        CHECK (account_id IS NOT NULL OR client_id IS NOT NULL),
    CONSTRAINT consent_phone_recorder_chk
        CHECK (source <> 'PHONE' OR recorded_by IS NOT NULL),
    CONSTRAINT consent_withdrawn_after_given_chk
        CHECK (withdrawn_at IS NULL OR withdrawn_at >= given_at)
);

CREATE INDEX consent_account_idx ON consent (account_id);
CREATE INDEX consent_client_idx ON consent (client_id);
CREATE INDEX consent_recorded_by_idx ON consent (recorded_by);

CREATE TYPE caregiver_link_status AS ENUM (
    'PENDING',
    'ACTIVE',
    'REJECTED',
    'REVOKED'
);

CREATE TABLE client_caregiver (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    client_id     bigint NOT NULL REFERENCES client (id),
    caregiver_id  bigint NOT NULL REFERENCES account (id),
    status        caregiver_link_status NOT NULL DEFAULT 'PENDING',
    consent_id    bigint REFERENCES consent (id),
    created_at    timestamptz NOT NULL DEFAULT now(),
    decided_at    timestamptz,
    revoked_at    timestamptz,
    CONSTRAINT client_caregiver_pending_chk
        CHECK (status <> 'PENDING' OR (consent_id IS NULL AND decided_at IS NULL AND revoked_at IS NULL)),
    CONSTRAINT client_caregiver_active_chk
        CHECK (status <> 'ACTIVE' OR (consent_id IS NOT NULL AND decided_at IS NOT NULL AND revoked_at IS NULL)),
    CONSTRAINT client_caregiver_rejected_chk
        CHECK (status <> 'REJECTED' OR (consent_id IS NULL AND decided_at IS NOT NULL AND revoked_at IS NULL)),
    CONSTRAINT client_caregiver_revoked_chk
        CHECK (status <> 'REVOKED' OR revoked_at IS NOT NULL)
);

CREATE UNIQUE INDEX client_caregiver_live_uq
    ON client_caregiver (client_id, caregiver_id)
    WHERE status IN ('PENDING', 'ACTIVE');

CREATE INDEX client_caregiver_caregiver_idx ON client_caregiver (caregiver_id, status, created_at DESC, id DESC);
CREATE INDEX client_caregiver_client_idx ON client_caregiver (client_id, status);
CREATE INDEX client_caregiver_consent_idx ON client_caregiver (consent_id);
