-- Make My Marriage V1 | PostgreSQL | Flyway baseline for a fresh database
-- Does not connect to or modify Neon. Run on an empty development branch first.
CREATE SCHEMA mmm;
SET LOCAL search_path = mmm, pg_catalog;

CREATE TABLE accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 full_name varchar(100) NOT NULL CHECK (btrim(full_name) <> ''),
 email varchar(255) NOT NULL CHECK (email=lower(btrim(email)) AND email<>'') UNIQUE,
 password_hash varchar(255) NOT NULL,
 verified_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE login_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 CHECK(expires_at>created_at)
);
CREATE TABLE account_tokens (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 token_hash bytea NOT NULL UNIQUE,
 token_type text NOT NULL CHECK(token_type IN ('EMAIL_VERIFICATION','PASSWORD_RESET')),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 used_at timestamptz, revoked_at timestamptz,
 CHECK(expires_at>created_at), CHECK(used_at IS NULL OR revoked_at IS NULL)
);
CREATE TABLE weddings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 bride_name varchar(100) NOT NULL,
 groom_name varchar(100) NOT NULL,
 wedding_date date NOT NULL,
 rsvp_deadline timestamptz NOT NULL,
 city text, title text, welcome_message text, cover_key text,
 status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','ARCHIVED')),
 created_by uuid NOT NULL REFERENCES accounts,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE memberships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL REFERENCES weddings ON DELETE CASCADE,
 account_id uuid NOT NULL REFERENCES accounts,
 role text NOT NULL CHECK(role IN ('OWNER','CO_ADMIN','ORGANIZER')),
 status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','REMOVED')),
 joined_at timestamptz NOT NULL DEFAULT now(),
 removed_at timestamptz, removed_by uuid,
 owner_of uuid GENERATED ALWAYS AS
   (CASE WHEN role='OWNER' AND status='ACTIVE' THEN wedding_id END) STORED UNIQUE,
 UNIQUE(wedding_id,id),
 FOREIGN KEY(wedding_id,removed_by) REFERENCES memberships(wedding_id,id),
 CHECK((status='REMOVED')=(removed_at IS NOT NULL))
);
CREATE UNIQUE INDEX one_current_wedding ON memberships(account_id) WHERE status='ACTIVE';
CREATE UNIQUE INDEX one_co_admin ON memberships(wedding_id) WHERE role='CO_ADMIN' AND status='ACTIVE';
ALTER TABLE weddings ADD CONSTRAINT wedding_owner_required FOREIGN KEY(id)
 REFERENCES memberships(owner_of) DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE member_invitations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL REFERENCES weddings ON DELETE CASCADE,
 invited_by uuid NOT NULL,
 email varchar(255) NOT NULL CHECK(email=lower(btrim(email)) AND email<>''),
 invited_role text NOT NULL CHECK(invited_role IN ('CO_ADMIN','ORGANIZER')),
 token_hash bytea NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','ACCEPTED','EXPIRED','CANCELLED')),
 expires_at timestamptz NOT NULL,
 last_sent_at timestamptz, accepted_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(wedding_id,invited_by) REFERENCES memberships(wedding_id,id),
 CHECK(expires_at>created_at),
 CHECK((status='ACCEPTED')=(accepted_at IS NOT NULL))
);
CREATE UNIQUE INDEX one_pending_member_invite ON member_invitations(wedding_id,email) WHERE status='PENDING';

CREATE TABLE events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL REFERENCES weddings ON DELETE CASCADE,
 name varchar(100) NOT NULL CHECK(btrim(name)<>''),
 description text, venue varchar(500) NOT NULL, maps_url text,
 start_at timestamptz NOT NULL, end_at timestamptz NOT NULL,
 invitation_locked_at timestamptz,
 created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(wedding_id,id),
 FOREIGN KEY(wedding_id,created_by) REFERENCES memberships(wedding_id,id),
 CHECK(end_at>start_at)
);
-- All event mutations acquire the wedding row lock before checking overlap.
-- READ COMMITTED is required for this application transaction protocol.
CREATE TABLE tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL REFERENCES weddings ON DELETE CASCADE,
 event_id uuid,
 title varchar(150) NOT NULL CHECK(btrim(title)<>''), description text,
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','IN_PROGRESS','COMPLETED')),
 deadline timestamptz NOT NULL, created_by uuid NOT NULL,
 completed_by uuid, completed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(wedding_id,id),
 FOREIGN KEY(wedding_id,event_id) REFERENCES events(wedding_id,id),
 FOREIGN KEY(wedding_id,created_by) REFERENCES memberships(wedding_id,id),
 FOREIGN KEY(wedding_id,completed_by) REFERENCES memberships(wedding_id,id),
 CHECK((status='COMPLETED')=(completed_at IS NOT NULL)),
 CHECK((status='COMPLETED')=(completed_by IS NOT NULL))
);
CREATE TABLE task_assignments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL, task_id uuid NOT NULL, membership_id uuid NOT NULL,
 assigned_by uuid NOT NULL, assigned_at timestamptz NOT NULL DEFAULT now(),
 removed_at timestamptz, removed_by uuid,
 FOREIGN KEY(wedding_id,task_id) REFERENCES tasks(wedding_id,id) ON DELETE CASCADE,
 FOREIGN KEY(wedding_id,membership_id) REFERENCES memberships(wedding_id,id),
 FOREIGN KEY(wedding_id,assigned_by) REFERENCES memberships(wedding_id,id),
 FOREIGN KEY(wedding_id,removed_by) REFERENCES memberships(wedding_id,id)
);
CREATE UNIQUE INDEX unique_active_assignment ON task_assignments(task_id,membership_id) WHERE removed_at IS NULL;
CREATE TABLE task_comments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL, task_id uuid NOT NULL, membership_id uuid NOT NULL,
 comment_text text NOT NULL CHECK(btrim(comment_text)<>''),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(wedding_id,task_id) REFERENCES tasks(wedding_id,id) ON DELETE CASCADE,
 FOREIGN KEY(wedding_id,membership_id) REFERENCES memberships(wedding_id,id)
);
CREATE TABLE expenses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL REFERENCES weddings ON DELETE CASCADE, event_id uuid,
 title varchar(150) NOT NULL CHECK(btrim(title)<>''), description text,
 vendor_name varchar(150), vendor_phone varchar(20), vendor_email varchar(255),
 amount numeric(12,2) NOT NULL CHECK(amount>0 AND amount<>'NaN'::numeric),
 due_date date, is_paid boolean NOT NULL DEFAULT false, paid_at timestamptz,
 created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(wedding_id,event_id) REFERENCES events(wedding_id,id),
 FOREIGN KEY(wedding_id,created_by) REFERENCES memberships(wedding_id,id),
 CHECK(is_paid=(paid_at IS NOT NULL))
);
CREATE TABLE guest_families (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL REFERENCES weddings ON DELETE CASCADE,
 family_name varchar(150) NOT NULL CHECK(btrim(family_name)<>''),
 contact_name varchar(100), email varchar(255), phone varchar(20),
 family_size integer NOT NULL CHECK(family_size>0), notes text,
 created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(), removed_at timestamptz,
 UNIQUE(wedding_id,id), UNIQUE(id,family_size),
 FOREIGN KEY(wedding_id,created_by) REFERENCES memberships(wedding_id,id)
);
CREATE TABLE family_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL, family_id uuid NOT NULL, event_id uuid NOT NULL,
 added_by uuid NOT NULL, added_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(family_id,event_id), UNIQUE(wedding_id,id,family_id),
 FOREIGN KEY(wedding_id,family_id) REFERENCES guest_families(wedding_id,id) ON DELETE CASCADE,
 FOREIGN KEY(wedding_id,event_id) REFERENCES events(wedding_id,id) ON DELETE CASCADE,
 FOREIGN KEY(wedding_id,added_by) REFERENCES memberships(wedding_id,id)
);
CREATE TABLE invitation_links (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 family_id uuid NOT NULL UNIQUE REFERENCES guest_families ON DELETE CASCADE,
 token_hash bytea NOT NULL UNIQUE, token_ciphertext bytea NOT NULL,
 is_active boolean NOT NULL DEFAULT true,
 first_shared_at timestamptz, last_sent_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(last_sent_at IS NULL OR first_shared_at IS NOT NULL)
);
CREATE TABLE rsvps (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL, family_event_id uuid NOT NULL UNIQUE,
 family_id uuid NOT NULL, family_size integer NOT NULL,
 response text NOT NULL CHECK(response IN ('ACCEPTED','DECLINED','MAYBE')),
 attending_count integer NOT NULL,
 response_source text NOT NULL CHECK(response_source IN ('GUEST','ADMIN')),
 recorded_by uuid,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(wedding_id,family_event_id,family_id) REFERENCES family_events(wedding_id,id,family_id) ON DELETE CASCADE,
 FOREIGN KEY(family_id,family_size) REFERENCES guest_families(id,family_size) ON UPDATE CASCADE ON DELETE CASCADE,
 FOREIGN KEY(wedding_id,recorded_by) REFERENCES memberships(wedding_id,id),
 CHECK((response='ACCEPTED' AND attending_count BETWEEN 1 AND family_size) OR
       (response IN ('DECLINED','MAYBE') AND attending_count=0)),
 CHECK((response_source='ADMIN')=(recorded_by IS NOT NULL))
);
CREATE TABLE albums (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL REFERENCES weddings ON DELETE CASCADE, event_id uuid,
 name varchar(100) NOT NULL CHECK(btrim(name)<>''), description text, created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(wedding_id,id),
 FOREIGN KEY(wedding_id,event_id) REFERENCES events(wedding_id,id),
 FOREIGN KEY(wedding_id,created_by) REFERENCES memberships(wedding_id,id)
);
CREATE TABLE photos (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL, album_id uuid NOT NULL, uploaded_by uuid NOT NULL,
 staging_key text NOT NULL UNIQUE, object_key text UNIQUE, preview_key text UNIQUE,
 original_filename varchar(255) NOT NULL,
 content_type text NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
 file_size_bytes bigint NOT NULL CHECK(file_size_bytes BETWEEN 1 AND 5000000),
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','READY','FAILED')),
 created_at timestamptz NOT NULL DEFAULT now(), uploaded_at timestamptz,
 FOREIGN KEY(wedding_id,album_id) REFERENCES albums(wedding_id,id) ON DELETE CASCADE,
 FOREIGN KEY(wedding_id,uploaded_by) REFERENCES memberships(wedding_id,id),
 CHECK(status<>'READY' OR (object_key IS NOT NULL AND preview_key IS NOT NULL AND uploaded_at IS NOT NULL))
);
CREATE TABLE gallery_links (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL UNIQUE REFERENCES weddings ON DELETE CASCADE,
 token_hash bytea NOT NULL UNIQUE, token_ciphertext bytea NOT NULL,
 is_active boolean NOT NULL DEFAULT true, created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(wedding_id,created_by) REFERENCES memberships(wedding_id,id)
);
CREATE TABLE notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid NOT NULL, recipient_id uuid NOT NULL,
 type varchar(40) NOT NULL, title varchar(150) NOT NULL, message text NOT NULL,
 entity_type varchar(30), entity_id uuid, deduplication_key varchar(255) NOT NULL,
 read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(recipient_id,deduplication_key),
 FOREIGN KEY(wedding_id,recipient_id) REFERENCES memberships(wedding_id,id) ON DELETE CASCADE
);
CREATE TABLE email_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 wedding_id uuid REFERENCES weddings ON DELETE CASCADE,
 recipient_email varchar(255) NOT NULL,
 email_type varchar(40) NOT NULL,
 payload jsonb NOT NULL DEFAULT '{}'::jsonb, payload_ciphertext bytea,
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PROCESSING','SENT','RETRY','FAILED','CANCELLED','UNKNOWN')),
 priority smallint NOT NULL DEFAULT 10,
 attempt_count integer NOT NULL DEFAULT 0 CHECK(attempt_count>=0),
 next_attempt_at timestamptz NOT NULL DEFAULT now(), lease_until timestamptz,
 lease_token uuid, deduplication_key varchar(255) NOT NULL UNIQUE,
 provider_message_id varchar(255), last_error text, expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), sent_at timestamptz,
 CHECK((status='SENT')=(sent_at IS NOT NULL))
);
-- One reservation per send attempt. Coordinate quota admission with a transaction
-- advisory lock for the configured provider/account/period, not with a count alone.
CREATE TABLE send_reservations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 email_job_id uuid REFERENCES email_jobs ON DELETE SET NULL,
 attempt_number integer NOT NULL CHECK(attempt_number>0),
 quota_date date NOT NULL,
 status text NOT NULL CHECK(status IN ('RESERVED','CONSUMED','RELEASED','UNKNOWN')),
 reserved_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz,
 UNIQUE(email_job_id,attempt_number)
);
CREATE TABLE file_cleanup (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 object_key varchar(500) NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PROCESSING','RETRY','COMPLETED','FAILED')),
 reason varchar(40) NOT NULL,
 attempt_count integer NOT NULL DEFAULT 0 CHECK(attempt_count>=0),
 next_attempt_at timestamptz NOT NULL DEFAULT now(), lease_until timestamptz,
 lease_token uuid, last_error text, created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
 CHECK((status='COMPLETED')=(completed_at IS NOT NULL))
);

CREATE INDEX sessions_by_account ON login_sessions(account_id) WHERE revoked_at IS NULL;
CREATE INDEX tokens_by_account ON account_tokens(account_id,token_type);
CREATE INDEX wedding_members ON memberships(wedding_id,status);
CREATE INDEX event_calendar ON events(wedding_id,start_at);
CREATE INDEX task_deadlines ON tasks(wedding_id,deadline) WHERE status<>'COMPLETED';
CREATE INDEX task_event ON tasks(wedding_id,event_id);
CREATE INDEX my_tasks ON task_assignments(membership_id,task_id) WHERE removed_at IS NULL;
CREATE INDEX assignment_task ON task_assignments(wedding_id,task_id);
CREATE INDEX task_comment_time ON task_comments(task_id,created_at);
CREATE INDEX expense_wedding_paid ON expenses(wedding_id,is_paid);
CREATE INDEX expense_event ON expenses(wedding_id,event_id);
CREATE INDEX expense_reminders ON expenses(due_date) WHERE NOT is_paid;
CREATE INDEX family_search ON guest_families(wedding_id,lower(family_name)) WHERE removed_at IS NULL;
CREATE INDEX event_guest_list ON family_events(wedding_id,event_id,family_id);
CREATE INDEX album_event ON albums(wedding_id,event_id);
CREATE INDEX album_photos ON photos(album_id,status,created_at);
CREATE INDEX notification_inbox ON notifications(recipient_id,created_at DESC);
CREATE INDEX notification_unread ON notifications(recipient_id) WHERE read_at IS NULL;
CREATE INDEX mail_queue ON email_jobs(priority,next_attempt_at) WHERE status IN ('PENDING','RETRY');
CREATE INDEX quota_usage ON send_reservations(quota_date,status);
CREATE INDEX cleanup_queue ON file_cleanup(next_attempt_at) WHERE status IN ('PENDING','RETRY');

-- Prevent role changes and preserve historical membership associations.
CREATE FUNCTION guard_membership() RETURNS trigger LANGUAGE plpgsql SET search_path=mmm,pg_catalog AS $$
BEGIN
 IF OLD.role<>NEW.role OR OLD.account_id<>NEW.account_id OR OLD.wedding_id<>NEW.wedding_id
    OR (OLD.status='REMOVED' AND NEW.status<>'REMOVED') THEN
   RAISE EXCEPTION 'Membership identity/role cannot be changed; create a new membership' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_membership_update BEFORE UPDATE ON memberships FOR EACH ROW EXECUTE FUNCTION guard_membership();

-- Concurrency: service must lock wedding FOR UPDATE first, then check current schedule.
CREATE FUNCTION guard_event() RETURNS trigger LANGUAGE plpgsql SET search_path=mmm,pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.invitation_locked_at IS NOT NULL AND EXISTS(SELECT 1 FROM weddings WHERE id=OLD.wedding_id) THEN
   RAISE EXCEPTION 'Shared event cannot be deleted' USING ERRCODE='23514';
  END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' THEN
  IF OLD.wedding_id<>NEW.wedding_id OR (OLD.invitation_locked_at IS NOT NULL AND
      OLD.invitation_locked_at IS DISTINCT FROM NEW.invitation_locked_at) THEN
   RAISE EXCEPTION 'Event wedding and permanent share lock cannot change' USING ERRCODE='23514';
  END IF;
 END IF;
 PERFORM 1 FROM weddings WHERE id=NEW.wedding_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM events e WHERE e.wedding_id=NEW.wedding_id AND e.id<>NEW.id
     AND e.start_at<NEW.end_at AND NEW.start_at<e.end_at) THEN
  RAISE EXCEPTION 'Overlapping event schedule' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_event_schedule BEFORE INSERT OR UPDATE OR DELETE ON events FOR EACH ROW EXECUTE FUNCTION guard_event();

-- Regeneration updates the existing link row. Preserve the original share timestamp.
CREATE FUNCTION preserve_invitation_share_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.first_shared_at IS NOT NULL THEN
  NEW.first_shared_at := OLD.first_shared_at;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER preserve_invitation_share_history BEFORE UPDATE ON invitation_links
 FOR EACH ROW EXECUTE FUNCTION preserve_invitation_share_history();

-- Conservative lock: once a real share/send is initiated, lock all included events.
CREATE FUNCTION lock_shared_events() RETURNS trigger LANGUAGE plpgsql SET search_path=mmm,pg_catalog AS $$
BEGIN
 IF TG_TABLE_NAME='invitation_links' THEN
  IF NEW.first_shared_at IS NOT NULL THEN
   UPDATE events SET invitation_locked_at=now()
    WHERE invitation_locked_at IS NULL AND id IN(SELECT event_id FROM family_events WHERE family_id=NEW.family_id);
  END IF;
 ELSIF TG_TABLE_NAME='family_events' THEN
  IF EXISTS(SELECT 1 FROM invitation_links WHERE family_id=NEW.family_id AND first_shared_at IS NOT NULL) THEN
   UPDATE events SET invitation_locked_at=now() WHERE id=NEW.event_id AND invitation_locked_at IS NULL;
  END IF;
 ELSE
  UPDATE events SET invitation_locked_at=now() WHERE invitation_locked_at IS NULL AND id IN
   (SELECT event_id FROM family_events WHERE id=NEW.family_event_id);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER share_invitation AFTER INSERT OR UPDATE OF first_shared_at,is_active ON invitation_links
 FOR EACH ROW EXECUTE FUNCTION lock_shared_events();
CREATE TRIGGER share_added_event AFTER INSERT ON family_events FOR EACH ROW EXECUTE FUNCTION lock_shared_events();
CREATE TRIGGER share_rsvp AFTER INSERT OR UPDATE ON rsvps FOR EACH ROW EXECUTE FUNCTION lock_shared_events();

CREATE FUNCTION queue_photo_cleanup() RETURNS trigger LANGUAGE plpgsql SET search_path=mmm,pg_catalog AS $$
BEGIN
 INSERT INTO file_cleanup(object_key,reason)
 SELECT k,'PHOTO_REMOVED' FROM unnest(ARRAY[OLD.staging_key,OLD.object_key,OLD.preview_key]) AS x(k)
 WHERE k IS NOT NULL ON CONFLICT(object_key) DO NOTHING;
 RETURN OLD;
END $$;
CREATE TRIGGER cleanup_deleted_photo AFTER DELETE ON photos FOR EACH ROW EXECUTE FUNCTION queue_photo_cleanup();
CREATE FUNCTION queue_wedding_cover_cleanup() RETURNS trigger LANGUAGE plpgsql SET search_path=mmm,pg_catalog AS $$
BEGIN
 IF OLD.cover_key IS NOT NULL THEN
  IF TG_OP='DELETE' THEN
   INSERT INTO file_cleanup(object_key,reason) VALUES(OLD.cover_key,'COVER_REMOVED') ON CONFLICT DO NOTHING;
  ELSIF OLD.cover_key IS DISTINCT FROM NEW.cover_key THEN
   INSERT INTO file_cleanup(object_key,reason) VALUES(OLD.cover_key,'COVER_REMOVED') ON CONFLICT DO NOTHING;
  END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER cleanup_cover AFTER UPDATE OF cover_key OR DELETE ON weddings
 FOR EACH ROW EXECUTE FUNCTION queue_wedding_cover_cleanup();

CREATE VIEW event_attendance AS
 SELECT e.wedding_id,e.id AS event_id,e.name,
 count(f.id) AS invited_families,coalesce(sum(f.family_size),0) AS invited_people,
 count(f.id) FILTER(WHERE r.id IS NULL OR r.response='MAYBE') AS awaiting_families,
 coalesce(sum(r.attending_count) FILTER(WHERE f.id IS NOT NULL),0) AS confirmed_people
 FROM events e LEFT JOIN family_events fe ON fe.wedding_id=e.wedding_id AND fe.event_id=e.id
 LEFT JOIN guest_families f ON f.id=fe.family_id AND f.removed_at IS NULL
 LEFT JOIN rsvps r ON r.family_event_id=fe.id GROUP BY e.id;
CREATE VIEW expense_totals AS
 SELECT w.id AS wedding_id,coalesce(sum(e.amount),0) AS payable,
 coalesce(sum(e.amount) FILTER(WHERE e.is_paid),0) AS paid,
 coalesce(sum(e.amount) FILTER(WHERE NOT e.is_paid),0) AS pending
 FROM weddings w LEFT JOIN expenses e ON e.wedding_id=w.id GROUP BY w.id;
-- Spring Boot owns active/archived authorization, member invitation matching,
-- assignment count on creation, RSVP deadline, reminder eligibility and worker protocols.
-- Always use fully qualified mmm tables or configure Flyway/JPA schema explicitly.
