-- Run separately after Flyway applies V1 and V2 in a disposable database.
-- Synthetic data only. All fixture changes are rolled back.
BEGIN;
SET LOCAL search_path=mmm,pg_catalog;
DO $$
DECLARE
 a uuid; b uuid; c uuid; d uuid; e uuid; w uuid; w2 uuid; m uuid; m2 uuid; org uuid;
 ev uuid; ev2 uuid; task uuid; fam uuid; fe uuid; alb uuid; ph uuid;
 job uuid; reservation uuid;
 staging text := 'fixture/staging/' || gen_random_uuid();
 final_key text := 'fixture/final/' || gen_random_uuid();
 preview_key text := 'fixture/preview/' || gen_random_uuid();
 cover text := 'fixture/cover/' || gen_random_uuid();
 shared_at timestamptz := now() - interval '1 day';
 failed_constraint text;
BEGIN
 INSERT INTO accounts(full_name,email,password_hash) VALUES
 ('Owner A','fixture-owner-a@example.invalid','not-a-real-password-hash') RETURNING id INTO a;
 INSERT INTO accounts(full_name,email,password_hash) VALUES
 ('Owner B','fixture-owner-b@example.invalid','not-a-real-password-hash') RETURNING id INTO b;
 INSERT INTO accounts(full_name,email,password_hash) VALUES
 ('Organizer','fixture-organizer@example.invalid','not-a-real-password-hash') RETURNING id INTO c;
 INSERT INTO accounts(full_name,email,password_hash) VALUES
 ('Co-admin','fixture-co-admin@example.invalid','not-a-real-password-hash') RETURNING id INTO d;
 INSERT INTO accounts(full_name,email,password_hash) VALUES
 ('Second co-admin','fixture-co-admin-2@example.invalid','not-a-real-password-hash') RETURNING id INTO e;
 INSERT INTO weddings(bride_name,groom_name,wedding_date,rsvp_deadline,created_by)
 VALUES('A','B','2027-02-18','2027-02-15 18:00+05:30',a) RETURNING id INTO w;
 INSERT INTO memberships(wedding_id,account_id,role) VALUES(w,a,'OWNER') RETURNING id INTO m;
 INSERT INTO weddings(bride_name,groom_name,wedding_date,rsvp_deadline,created_by)
 VALUES('C','D','2027-02-18','2027-02-15 18:00+05:30',b) RETURNING id INTO w2;
 INSERT INTO memberships(wedding_id,account_id,role) VALUES(w2,b,'OWNER') RETURNING id INTO m2;
 SET CONSTRAINTS wedding_owner_required IMMEDIATE;
 BEGIN
  INSERT INTO weddings(bride_name,groom_name,wedding_date,rsvp_deadline,created_by)
  VALUES('No','Owner','2027-02-18','2027-02-15 18:00+05:30',c);
  RAISE EXCEPTION 'Failed: wedding without an owner permitted';
 EXCEPTION WHEN foreign_key_violation THEN
  GET STACKED DIAGNOSTICS failed_constraint = CONSTRAINT_NAME;
  IF failed_constraint IS DISTINCT FROM 'wedding_owner_required' THEN RAISE; END IF;
 END;
 INSERT INTO memberships(wedding_id,account_id,role) VALUES(w,d,'CO_ADMIN');
 BEGIN
  INSERT INTO memberships(wedding_id,account_id,role) VALUES(w,e,'CO_ADMIN');
  RAISE EXCEPTION 'Failed: second active co-admin permitted';
 EXCEPTION WHEN unique_violation THEN
  GET STACKED DIAGNOSTICS failed_constraint = CONSTRAINT_NAME;
  IF failed_constraint IS DISTINCT FROM 'one_co_admin' THEN RAISE; END IF;
 END;
 INSERT INTO memberships(wedding_id,account_id,role) VALUES(w,c,'ORGANIZER') RETURNING id INTO org;
 BEGIN
  INSERT INTO memberships(wedding_id,account_id,role) VALUES(w2,c,'ORGANIZER');
  RAISE EXCEPTION 'Failed: second active membership permitted';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 UPDATE memberships SET status='REMOVED',removed_at=now(),removed_by=m WHERE id=org;
 INSERT INTO memberships(wedding_id,account_id,role) VALUES(w2,c,'ORGANIZER');
 INSERT INTO events(wedding_id,name,venue,start_at,end_at,created_by)
 VALUES(w,'Haldi','Home','2027-02-16 10:00+05:30','2027-02-16 12:00+05:30',m) RETURNING id INTO ev;
 INSERT INTO events(wedding_id,name,venue,start_at,end_at,created_by)
 VALUES(w,'Haldi','Home','2027-02-16 12:00+05:30','2027-02-16 13:00+05:30',m) RETURNING id INTO ev2;
 BEGIN
  INSERT INTO events(wedding_id,name,venue,start_at,end_at,created_by)
  VALUES(w,'Conflict','Home','2027-02-16 11:00+05:30','2027-02-16 12:30+05:30',m);
  RAISE EXCEPTION 'Failed: overlapping event permitted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO tasks(wedding_id,event_id,title,deadline,created_by)
 VALUES(w,ev,'Book venue','2027-02-10 18:00+05:30',m) RETURNING id INTO task;
 BEGIN
  DELETE FROM events WHERE id=ev;
  RAISE EXCEPTION 'Failed: event with a linked task deleted';
 EXCEPTION WHEN foreign_key_violation THEN
  GET STACKED DIAGNOSTICS failed_constraint = CONSTRAINT_NAME;
  IF failed_constraint IS DISTINCT FROM 'tasks_wedding_id_event_id_fkey' THEN RAISE; END IF;
 END;
 INSERT INTO task_assignments(wedding_id,task_id,membership_id,assigned_by) VALUES(w,task,m,m);
 BEGIN
  INSERT INTO task_assignments(wedding_id,task_id,membership_id,assigned_by) VALUES(w,task,m2,m);
  RAISE EXCEPTION 'Failed: cross-wedding assignment permitted';
 EXCEPTION WHEN foreign_key_violation THEN
  GET STACKED DIAGNOSTICS failed_constraint = CONSTRAINT_NAME;
  IF failed_constraint IS DISTINCT FROM 'task_assignments_wedding_id_membership_id_fkey' THEN RAISE; END IF;
 END;
 BEGIN
  INSERT INTO expenses(wedding_id,title,amount,is_paid,created_by) VALUES(w,'Bad',200,true,m);
  RAISE EXCEPTION 'Failed: inconsistent payment accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO expenses(wedding_id,event_id,title,amount,is_paid,paid_at,created_by)
 VALUES(w,ev,'Flowers',200,true,now(),m);
 INSERT INTO expenses(wedding_id,title,amount,created_by) VALUES(w,'Decor',50,m);
 IF NOT EXISTS(SELECT 1 FROM expense_totals WHERE wedding_id=w
               AND payable=250 AND paid=200 AND pending=50) THEN
  RAISE EXCEPTION 'Failed: payable, paid or pending total';
 END IF;
 INSERT INTO guest_families(wedding_id,family_name,family_size,created_by)
 VALUES(w,'Fixture family',4,m) RETURNING id INTO fam;
 INSERT INTO family_events(wedding_id,family_id,event_id,added_by)
 VALUES(w,fam,ev,m) RETURNING id INTO fe;
 BEGIN
  INSERT INTO rsvps(wedding_id,family_event_id,family_id,family_size,response,attending_count,response_source)
  VALUES(w,fe,fam,4,'ACCEPTED',5,'GUEST');
  RAISE EXCEPTION 'Failed: RSVP exceeds family size';
 EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO rsvps(wedding_id,family_event_id,family_id,family_size,response,attending_count,response_source)
 VALUES(w,fe,fam,4,'ACCEPTED',4,'GUEST');
 BEGIN
  UPDATE guest_families SET family_size=3 WHERE id=fam;
  RAISE EXCEPTION 'Failed: family reduced below RSVP';
 EXCEPTION WHEN check_violation THEN NULL; END;
 IF NOT EXISTS(SELECT 1 FROM event_attendance WHERE event_id=ev
               AND invited_families=1 AND invited_people=4 AND awaiting_families=0 AND confirmed_people=4) THEN
  RAISE EXCEPTION 'Failed: attendance counts';
 END IF;
 BEGIN
  DELETE FROM events WHERE id=ev;
  RAISE EXCEPTION 'Failed: shared event deleted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO invitation_links(family_id,token_hash,token_ciphertext,first_shared_at)
 VALUES(fam,decode('a1','hex'),decode('b1','hex'),shared_at);
 UPDATE invitation_links SET is_active=false WHERE family_id=fam;
 INSERT INTO family_events(wedding_id,family_id,event_id,added_by) VALUES(w,fam,ev2,m);
 IF NOT EXISTS(SELECT 1 FROM events WHERE id=ev2 AND invitation_locked_at IS NOT NULL) THEN
  RAISE EXCEPTION 'Failed: new event not locked for previously shared inactive invitation';
 END IF;
 UPDATE invitation_links SET token_hash=decode('a2','hex'),token_ciphertext=decode('b2','hex'),
  is_active=true,first_shared_at=NULL WHERE family_id=fam;
 UPDATE invitation_links SET first_shared_at=now() WHERE family_id=fam;
 IF NOT EXISTS(SELECT 1 FROM invitation_links WHERE family_id=fam AND is_active AND first_shared_at=shared_at) THEN
  RAISE EXCEPTION 'Failed: regeneration or later sharing changed the original share timestamp';
 END IF;
 UPDATE guest_families SET removed_at=now() WHERE id=fam;
 UPDATE invitation_links SET is_active=false WHERE family_id=fam;
 IF NOT EXISTS(SELECT 1 FROM event_attendance WHERE event_id=ev
               AND invited_families=0 AND invited_people=0 AND awaiting_families=0 AND confirmed_people=0) THEN
  RAISE EXCEPTION 'Failed: removed family included';
 END IF;
 INSERT INTO albums(wedding_id,event_id,name,created_by) VALUES(w,ev,'Haldi photos',m) RETURNING id INTO alb;
 INSERT INTO photos(wedding_id,album_id,uploaded_by,staging_key,original_filename,content_type,file_size_bytes)
 VALUES(w,alb,m,staging,'test.jpg','image/jpeg',100) RETURNING id INTO ph;
 DELETE FROM photos WHERE id=ph;
 IF NOT EXISTS(SELECT 1 FROM file_cleanup WHERE object_key=staging AND reason='PHOTO_REMOVED') THEN
  RAISE EXCEPTION 'Failed: cleanup job missing';
 END IF;

 UPDATE weddings SET cover_key=cover WHERE id=w;
 INSERT INTO photos(wedding_id,album_id,uploaded_by,staging_key,object_key,preview_key,
                    original_filename,content_type,file_size_bytes,status,uploaded_at)
 VALUES(w,alb,m,'fixture/staging/' || gen_random_uuid(),final_key,preview_key,
        'ready.jpg','image/jpeg',100,'READY',now());
 INSERT INTO email_jobs(wedding_id,recipient_email,email_type,deduplication_key)
 VALUES(w,'fixture-guest@example.invalid','INVITATION','fixture/' || gen_random_uuid()) RETURNING id INTO job;
 INSERT INTO send_reservations(email_job_id,attempt_number,quota_date,status)
 VALUES(job,1,current_date,'CONSUMED') RETURNING id INTO reservation;

 -- Whole-wedding deletion is the only operation in this fixture that defers these references.
 SET CONSTRAINTS
  member_invitations_wedding_id_invited_by_fkey,
  events_wedding_id_created_by_fkey,
  tasks_wedding_id_event_id_fkey,
  tasks_wedding_id_created_by_fkey,
  tasks_wedding_id_completed_by_fkey,
  task_assignments_wedding_id_membership_id_fkey,
  task_assignments_wedding_id_assigned_by_fkey,
  task_assignments_wedding_id_removed_by_fkey,
  task_comments_wedding_id_membership_id_fkey,
  expenses_wedding_id_event_id_fkey,
  expenses_wedding_id_created_by_fkey,
  guest_families_wedding_id_created_by_fkey,
  family_events_wedding_id_added_by_fkey,
  rsvps_wedding_id_recorded_by_fkey,
  albums_wedding_id_event_id_fkey,
  albums_wedding_id_created_by_fkey,
  photos_wedding_id_uploaded_by_fkey,
  gallery_links_wedding_id_created_by_fkey DEFERRED;
 DELETE FROM weddings WHERE id=w;
 -- Force the pending checks now because the fixture ends with ROLLBACK.
 SET CONSTRAINTS ALL IMMEDIATE;
 IF EXISTS(SELECT 1 FROM weddings WHERE id=w)
    OR EXISTS(SELECT 1 FROM memberships WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM events WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM tasks WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM task_assignments WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM expenses WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM guest_families WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM family_events WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM invitation_links WHERE family_id=fam)
    OR EXISTS(SELECT 1 FROM rsvps WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM albums WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM photos WHERE wedding_id=w)
    OR EXISTS(SELECT 1 FROM email_jobs WHERE id=job) THEN
  RAISE EXCEPTION 'Failed: wedding-owned records did not cascade';
 END IF;
 IF (SELECT count(*) FROM accounts WHERE id IN (a,b,c,d,e))<>5
    OR NOT EXISTS(SELECT 1 FROM weddings WHERE id=w2)
    OR NOT EXISTS(SELECT 1 FROM send_reservations WHERE id=reservation AND email_job_id IS NULL AND status='CONSUMED')
    OR (SELECT count(*) FROM file_cleanup WHERE object_key IN (staging,final_key,preview_key) AND reason='PHOTO_REMOVED')<>3
    OR NOT EXISTS(SELECT 1 FROM file_cleanup WHERE object_key=cover AND reason='COVER_REMOVED') THEN
  RAISE EXCEPTION 'Failed: deletion did not preserve accounts, other wedding, quota history or media cleanup';
 END IF;
 RAISE NOTICE 'Fixture checks passed';
END $$;
ROLLBACK;
