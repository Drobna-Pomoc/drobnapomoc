-- city
INSERT INTO city (name) VALUES
    ('Lublin'),   -- 1
    ('Chełm'),    -- 2
    ('Zamość');   -- 3

-- district
INSERT INTO district (city_id, name) VALUES
    (1, 'Wieniawa'),  -- 1
    (1, 'Czechów'),   -- 2
    (2, 'Centrum');   -- 3

-- service_category
INSERT INTO service_category (name, active) VALUES
    ('Hydraulik', true),   -- 1
    ('Elektryk', true),    -- 2
    ('Kominiarz', false);  -- 3

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- account (haslo dla kont testowych: Zielony-Rower-42)
INSERT INTO account (email, password_hash, first_name, last_name, phone) VALUES
    ('seed.anna@example.com',        '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Anna',    'Kowalska',    '+48600000001'),  -- 1
    ('seed.jan@example.com',         '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Jan',     'Nowak',       '+48600000002'),  -- 2
    ('seed.contractor1@example.com', '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Czesław', 'Fachowiec',   '+48600000003'),  -- 3
    ('seed.contractor2@example.com', '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Marek',   'Złotarączka', '+48600000004'),  -- 4
    ('seed.pending@example.com',     '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Piotr',   'Oczekujący',  '+48600000005'),  -- 5
    ('seed.consultant@example.com',  '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Dorota',  'Konsultant',  '+48600000006'),  -- 6
    ('seed.rejected@example.com',    '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Tomasz',  'Odrzucony',   '+48600000007'),  -- 7
    ('seed.suspended@example.com',   '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Paweł',   'Zawieszony',  '+48600000008'),  -- 8
    ('seed.admin@example.com',       '{bcrypt}' || crypt('Zielony-Rower-42', gen_salt('bf', 4)), 'Edward',  'Admin',       '+48600000009');  -- 9

-- account_role
INSERT INTO account_role (account_id, role) VALUES
    (1, 'CLIENT'),
    (2, 'CLIENT'),
    (3, 'CONTRACTOR'),
    (4, 'CONTRACTOR'),
    (5, 'CONTRACTOR'),
    (6, 'CONSULTANT'),
    (7, 'CLIENT'),
    (8, 'CONTRACTOR'),
    (9, 'ADMIN');

-- contractor_profile
INSERT INTO contractor_profile (account_id, verification_status, bio, application_note, rejection_reason,
                                verified_by, verified_at, submitted_at) VALUES
    (3, 'APPROVED',  'Hydraulik i elektryk', 'Uprawnienia SEP', NULL,                        1, '2026-11-19T10:00:00Z', '2026-11-18T08:00:00Z'),
    (4, 'APPROVED',  'Złota rączka',         NULL,              NULL,                        1, '2026-11-19T11:00:00Z', '2026-11-18T09:00:00Z'),
    (5, 'PENDING',   'Elektryk z Lublina',   'Proszę o weryfikację', NULL,                   NULL, NULL,                 '2026-11-18T10:00:00Z'),
    (7, 'REJECTED',  'Naprawy domowe',       'Brak certyfikatów', 'Brak opisu doświadczenia.', 6, '2026-11-20T10:00:00Z', '2026-11-18T11:00:00Z'),
    (8, 'SUSPENDED', 'Hydraulik',            NULL,              NULL,                        6, '2026-11-21T10:00:00Z', '2026-11-18T12:00:00Z');

-- contractor_category
INSERT INTO contractor_category (contractor_id, category_id) VALUES
    (3, 1),
    (3, 2);

-- contractor_district
INSERT INTO contractor_district (contractor_id, district_id) VALUES
    (3, 1),
    (3, 2);

-- client
INSERT INTO client (first_name, last_name, phone, street, house_number, apartment_number, postal_code, district_id,
                    anonymized_at) VALUES
    ('Janina', 'Nowak', '+48600123456', 'ul. Lipowa', '12A', '5', '20-001', 1, NULL),                       -- 1
    ('Zofia', 'Wiśniewska', '+48600123457', 'ul. Długa', '3', NULL, '20-002', 2, NULL),                     -- 2
    ('Henryk', 'Zieliński', '+48600123458', 'ul. Krótka', '7', NULL, '22-100', 3, NULL),                    -- 3
    ('Maria', 'Wójcik', '+48600123459', 'ul. Polna', '1', NULL, '20-003', 1, '2026-11-10T10:00:00Z');      -- 4

-- consent
INSERT INTO consent (type, source, client_id, policy_version, given_at) VALUES
    ('CAREGIVER_REPRESENTATION', 'WEB_FORM', 3, '1', '2026-11-15T10:00:00Z');  -- 1

-- client_caregiver
INSERT INTO client_caregiver (client_id, caregiver_id, status, consent_id, created_at, decided_at) VALUES
    (3, 7, 'ACTIVE', 1, '2026-11-15T09:00:00Z', '2026-11-15T10:00:00Z');  -- 1

-- consent (service request GDPR consents)
INSERT INTO consent (type, source, account_id, client_id, recorded_by, policy_version, given_at) VALUES
    ('DATA_PROCESSING', 'WEB_FORM', 1,    1, NULL, '1.0', '2026-11-20T10:00:00Z'), -- 2
    ('DATA_PROCESSING', 'WEB_FORM', 1,    2, NULL, '1.0', '2026-11-21T10:00:00Z'), -- 3
    ('DATA_PROCESSING', 'WEB_FORM', 2,    3, NULL, '1.0', '2026-11-22T10:00:00Z'), -- 4
    ('DATA_PROCESSING', 'WEB_FORM', NULL, 4, NULL, '1.0', '2026-10-18T10:00:00Z'); -- 5

-- service_request
INSERT INTO service_request (client_id, category_id, description, preferred_from, preferred_to, notify_target,
                             estimate_min_minor, estimate_max_minor, estimated_at, expires_at, status, channel,
                             created_by, consent_id, created_at, updated_at) VALUES
    (1, 1, 'Cieknie kran w kuchni, trzeba wymienić uszczelkę.', '2026-12-01T08:00:00Z', '2026-12-01T14:00:00Z', 'CLIENT',
     NULL, NULL, NULL, '2026-12-04T10:00:00Z', 'NEW', 'WEB_FORM', 1, 2, '2026-11-20T10:00:00Z', '2026-11-20T10:00:00Z'),        -- 1
    (2, 2, 'Nie działa gniazdko w łazience.', NULL, NULL, 'CAREGIVER',
     8000, 15000, '2026-11-21T12:00:00Z', '2026-12-05T10:00:00Z', 'PRICED', 'WEB_FORM', 1, 3, '2026-11-21T10:00:00Z', '2026-11-21T12:00:00Z'), -- 2
    (3, 1, 'Zapchany odpływ w wannie.', NULL, NULL, 'CLIENT',
     NULL, NULL, NULL, '2026-12-06T10:00:00Z', 'ACCEPTED', 'WEB_FORM', 2, 4, '2026-11-22T10:00:00Z', '2026-11-22T10:00:00Z'),   -- 3
    (4, 1, 'Kapie woda spod zlewu.', NULL, NULL, 'CLIENT',
     NULL, NULL, NULL, '2026-11-01T10:00:00Z', 'NEW', 'WEB_FORM', NULL, 5, '2026-10-18T10:00:00Z', '2026-10-18T10:00:00Z');    -- 4

-- offer
INSERT INTO offer (request_id, contractor_id, price_minor, proposed_start, status, submitted_at, decided_at, decided_via) VALUES
    (3, 4, 15000, '2026-12-02T09:00:00Z', 'ACCEPTED',  '2026-11-22T11:00:00Z', '2026-11-22T12:00:00Z', 'APP'),  -- 1
    (3, 4, 17000, '2026-12-03T09:00:00Z', 'WITHDRAWN', '2026-11-22T10:30:00Z', '2026-11-22T10:45:00Z', NULL);  -- 2

-- assignment
INSERT INTO assignment (request_id, offer_id, contractor_id, scheduled_start, price_minor, visit_code, created_at) VALUES
    (3, 1, 4, '2026-12-02T09:00:00Z', 15000, '4821', '2026-11-22T12:00:00Z');  -- 1
