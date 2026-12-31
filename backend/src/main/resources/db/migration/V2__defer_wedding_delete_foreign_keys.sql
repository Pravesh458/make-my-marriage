-- Wedding deletion cascades through memberships, events and the rows that reference them.
-- These references stay immediate unless the deletion transaction explicitly defers them.
ALTER TABLE mmm.member_invitations
 ALTER CONSTRAINT member_invitations_wedding_id_invited_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.events
 ALTER CONSTRAINT events_wedding_id_created_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.tasks
 ALTER CONSTRAINT tasks_wedding_id_event_id_fkey DEFERRABLE INITIALLY IMMEDIATE,
 ALTER CONSTRAINT tasks_wedding_id_created_by_fkey DEFERRABLE INITIALLY IMMEDIATE,
 ALTER CONSTRAINT tasks_wedding_id_completed_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.task_assignments
 ALTER CONSTRAINT task_assignments_wedding_id_membership_id_fkey DEFERRABLE INITIALLY IMMEDIATE,
 ALTER CONSTRAINT task_assignments_wedding_id_assigned_by_fkey DEFERRABLE INITIALLY IMMEDIATE,
 ALTER CONSTRAINT task_assignments_wedding_id_removed_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.task_comments
 ALTER CONSTRAINT task_comments_wedding_id_membership_id_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.expenses
 ALTER CONSTRAINT expenses_wedding_id_event_id_fkey DEFERRABLE INITIALLY IMMEDIATE,
 ALTER CONSTRAINT expenses_wedding_id_created_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.guest_families
 ALTER CONSTRAINT guest_families_wedding_id_created_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.family_events
 ALTER CONSTRAINT family_events_wedding_id_added_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.rsvps
 ALTER CONSTRAINT rsvps_wedding_id_recorded_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.albums
 ALTER CONSTRAINT albums_wedding_id_event_id_fkey DEFERRABLE INITIALLY IMMEDIATE,
 ALTER CONSTRAINT albums_wedding_id_created_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.photos
 ALTER CONSTRAINT photos_wedding_id_uploaded_by_fkey DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE mmm.gallery_links
 ALTER CONSTRAINT gallery_links_wedding_id_created_by_fkey DEFERRABLE INITIALLY IMMEDIATE;
