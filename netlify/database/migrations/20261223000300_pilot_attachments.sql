ALTER TABLE application_drafts DROP CONSTRAINT IF EXISTS application_drafts_payload_check;
ALTER TABLE application_drafts ADD CONSTRAINT draft_size CHECK(char_length(payload)<=3700000);
ALTER TABLE pilot_cases DROP CONSTRAINT IF EXISTS pilot_cases_payload_check;
ALTER TABLE pilot_cases ADD CONSTRAINT case_size CHECK(char_length(payload)<=3700000);
