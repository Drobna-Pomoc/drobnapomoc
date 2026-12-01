ALTER TYPE token_purpose ADD VALUE 'CONFIRM_CAREGIVER';
ALTER TYPE sms_kind ADD VALUE 'CAREGIVER_CONSENT_LINK';

ALTER TABLE access_token
    ALTER COLUMN request_id DROP NOT NULL,
    ADD COLUMN caregiver_link_id bigint REFERENCES client_caregiver (id),
    DROP CONSTRAINT access_token_assignment_purpose_chk,
    ADD CONSTRAINT access_token_target_purpose_chk CHECK (
        (purpose::text IN ('TRACK_REQUEST', 'REVIEW_OFFERS')
            AND request_id IS NOT NULL AND assignment_id IS NULL AND caregiver_link_id IS NULL)
        OR (purpose::text IN ('CONFIRM_WORK', 'CONFIRM_QUALITY')
            AND request_id IS NOT NULL AND assignment_id IS NOT NULL AND caregiver_link_id IS NULL)
        OR (purpose::text = 'CONFIRM_CAREGIVER'
            AND request_id IS NULL AND assignment_id IS NULL AND caregiver_link_id IS NOT NULL)
    );

CREATE INDEX access_token_caregiver_link_idx ON access_token (caregiver_link_id);

ALTER TABLE sms_message
    ADD COLUMN caregiver_link_id bigint REFERENCES client_caregiver (id),
    ADD CONSTRAINT sms_message_single_target_chk
        CHECK (NOT (request_id IS NOT NULL AND caregiver_link_id IS NOT NULL));

CREATE INDEX sms_message_caregiver_link_idx ON sms_message (caregiver_link_id);
