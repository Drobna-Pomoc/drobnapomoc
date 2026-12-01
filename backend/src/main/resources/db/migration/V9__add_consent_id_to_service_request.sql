ALTER TABLE service_request
    ADD COLUMN consent_id bigint REFERENCES consent (id);

DO $$
DECLARE
    rec RECORD;
    new_consent_id bigint;
BEGIN
    FOR rec IN
        SELECT id, client_id, created_by, channel, created_at
        FROM service_request
        WHERE consent_id IS NULL
    LOOP
        INSERT INTO consent (type, source, account_id, client_id, recorded_by, policy_version, given_at)
        VALUES (
            'DATA_PROCESSING'::consent_type,
            CASE WHEN rec.channel = 'PHONE' THEN 'PHONE'::consent_source ELSE 'WEB_FORM'::consent_source END,
            rec.created_by,
            rec.client_id,
            CASE WHEN rec.channel = 'PHONE' THEN rec.created_by ELSE NULL END,
            '1.0',
            rec.created_at
        )
        RETURNING id INTO new_consent_id;

        UPDATE service_request
        SET consent_id = new_consent_id
        WHERE id = rec.id;
    END LOOP;
END $$;

CREATE INDEX service_request_consent_idx ON service_request (consent_id);
