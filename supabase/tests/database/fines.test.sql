-- Run with: npx supabase test db
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(37);

-- Fixtures --------------------------------------------------------------------

INSERT INTO public.courses (id, name, short_name) VALUES
  (9101, 'Fined Course',  'FC'),
  (9102, 'Exempt Course', 'EC');
INSERT INTO public.yearlevels (id, name) VALUES
  (9101, 'Fined Year'),
  (9102, 'Exempt Year');

-- The signup trigger creates public.users and a pending user_requests row.
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'admin@pgtap-fines.local',    '{"first_name":"Ada","last_name":"Admin"}'),
  ('f0000000-0000-0000-0000-000000000002', 'present@pgtap-fines.local',  '{"first_name":"Pre","last_name":"Sent"}'),
  ('f0000000-0000-0000-0000-000000000003', 'absent@pgtap-fines.local',   '{"first_name":"Ab","last_name":"Sent"}'),
  ('f0000000-0000-0000-0000-000000000004', 'rejected@pgtap-fines.local', '{"first_name":"Rej","last_name":"Ected"}'),
  ('f0000000-0000-0000-0000-000000000005', 'course@pgtap-fines.local',   '{"first_name":"Ex","last_name":"Course"}'),
  ('f0000000-0000-0000-0000-000000000006', 'year@pgtap-fines.local',     '{"first_name":"Ex","last_name":"Year"}'),
  ('f0000000-0000-0000-0000-000000000007', 'late@pgtap-fines.local',     '{"first_name":"Late","last_name":"Joiner"}'),
  ('f0000000-0000-0000-0000-000000000008', 'pending@pgtap-fines.local',  '{"first_name":"Pen","last_name":"Ding"}');

UPDATE public.user_requests SET request_status = 'accept'
WHERE user_id <> 'f0000000-0000-0000-0000-000000000008';

-- Everyone but the late joiner had an account before the events.
UPDATE public.users SET created_at = now() - interval '1 day'
WHERE id <> 'f0000000-0000-0000-0000-000000000007';

INSERT INTO public.admins (id) VALUES ('f0000000-0000-0000-0000-000000000001');
INSERT INTO private.mfa_sessions (session_id, user_id)
VALUES ('f0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001');

INSERT INTO public.students (id, student_id, year_level, course) VALUES
  ('f0000000-0000-0000-0000-000000000002', 'FINE-0002', 9101, 9101),
  ('f0000000-0000-0000-0000-000000000003', 'FINE-0003', 9101, 9101),
  ('f0000000-0000-0000-0000-000000000004', 'FINE-0004', 9101, 9101),
  ('f0000000-0000-0000-0000-000000000005', 'FINE-0005', 9101, 9102),
  ('f0000000-0000-0000-0000-000000000006', 'FINE-0006', 9102, 9101),
  ('f0000000-0000-0000-0000-000000000007', 'FINE-0007', 9101, 9101),
  ('f0000000-0000-0000-0000-000000000008', 'FINE-0008', 9101, 9101);

INSERT INTO public.events (event_id, event_name, event_start, event_end, tag, takes_attendance, fine_amount) VALUES
  (9201, 'Closed fined event', now() - interval '3 hours',    now() - interval '2 hours', 'GENERAL', true,  50),
  (9202, 'Open fined event',   now() - interval '10 minutes', now() + interval '1 hour',  'GENERAL', true,  50),
  (9203, 'Closed free event',  now() - interval '3 hours',    now() - interval '2 hours', 'GENERAL', true,  0),
  (9204, 'Untracked event',    now() - interval '3 hours',    now() - interval '2 hours', 'GENERAL', false, 50);

-- Fines set on other events (seed data, or local testing) would fine these
-- students too. Rolled back with everything else.
UPDATE public.events SET fine_amount = 0 WHERE event_id NOT BETWEEN 9201 AND 9204;

INSERT INTO public.attendance (event_id, user_id, status, method) VALUES
  (9201, 'f0000000-0000-0000-0000-000000000002', 'present',  'manual'),
  (9201, 'f0000000-0000-0000-0000-000000000004', 'rejected', 'manual');

CREATE FUNCTION pg_temp.login(uid uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'session_id', uid)::text, true),
         set_config('role', 'authenticated', true);
$$;

CREATE FUNCTION pg_temp.fine_count(uid uuid) RETURNS integer LANGUAGE sql AS $$
  SELECT pg_temp.login(uid);
  SELECT count(*)::integer FROM public.my_fines();
$$;

-- Access ----------------------------------------------------------------------

SELECT ok(NOT has_function_privilege('anon', 'public.my_fines()', 'execute'), 'anon cannot read fines');
SELECT ok(
  NOT has_function_privilege('anon', 'public.resolve_fine(bigint, uuid, public.fine_status, numeric, text)', 'execute'),
  'anon cannot resolve fines'
);

SELECT pg_temp.login('f0000000-0000-0000-0000-000000000003');

SELECT throws_ok(
  $$SELECT public.set_event_fines(9201, 50, ARRAY[9102]::bigint[], ARRAY[9102]::bigint[])$$,
  'FINE_NOT_ADMIN',
  'students cannot configure fines'
);

-- Exemptions, set by an admin -------------------------------------------------

SELECT pg_temp.login('f0000000-0000-0000-0000-000000000001');

-- Every other course is exempt too, so students already in the database
-- (seed data locally) don't show up in these tests.
SELECT lives_ok(
  $$SELECT public.set_event_fines(9201, 50, (SELECT array_agg(id) FROM public.courses WHERE id <> 9101), ARRAY[9102]::bigint[])$$,
  'admins can set the fine and exemptions'
);

-- Who owes what ---------------------------------------------------------------

SELECT pg_temp.login('f0000000-0000-0000-0000-000000000003');

SELECT results_eq(
  'SELECT event_id, status, amount, amount_due, liable FROM public.my_fines()',
  $$VALUES (9201::bigint, 'pending'::public.fine_status, 50.00::numeric, 50.00::numeric, true)$$,
  'an absent student owes the closed event''s fine, and nothing for open, free or untracked events'
);

SELECT is(
  (SELECT attendance_status FROM public.my_fines()),
  NULL,
  'an absent student has no attendance status'
);

SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000002'), 0, 'present students owe nothing');
SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000004'), 1, 'rejected students are fined');
SELECT is(
  (SELECT attendance_status FROM public.my_fines()),
  'rejected'::public.attendance_status,
  'a rejected student''s fine shows the rejection'
);
SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000005'), 0, 'exempt courses owe nothing');
SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000006'), 0, 'exempt year levels owe nothing');
SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000007'), 0, 'accounts made after the event owe nothing');
SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000008'), 0, 'unapproved accounts owe nothing');
SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000001'), 0, 'admins without a student record owe nothing');

-- Clearing an exemption makes it count again.
SELECT pg_temp.login('f0000000-0000-0000-0000-000000000001');
SELECT public.set_event_fines(9201, 50, (SELECT array_agg(id) FROM public.courses WHERE id <> 9101), '{}'::bigint[]);
SELECT is(pg_temp.fine_count('f0000000-0000-0000-0000-000000000006'), 1, 'removing an exemption fines that year level again');
SELECT pg_temp.login('f0000000-0000-0000-0000-000000000001');
SELECT public.set_event_fines(9201, 50, (SELECT array_agg(id) FROM public.courses WHERE id <> 9101), ARRAY[9102]::bigint[]);

-- Students only see their own -------------------------------------------------

SELECT pg_temp.login('f0000000-0000-0000-0000-000000000003');

SELECT is((SELECT count(*)::int FROM public.admin_fines()), 0, 'students get nothing from the admin list');
SELECT is((SELECT pending_count::int FROM public.fine_totals()), 0, 'students get zero totals');

SELECT throws_ok(
  $$SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000003', 'waived')$$,
  'FINE_NOT_ADMIN',
  'students cannot resolve their own fine'
);

SELECT throws_ok(
  $$INSERT INTO public.fine_overrides (event_id, user_id, status, amount)
    VALUES (9201, 'f0000000-0000-0000-0000-000000000003', 'waived', 50)$$,
  '42501',
  NULL,
  'students cannot write overrides directly'
);

-- Admin list ------------------------------------------------------------------

SELECT pg_temp.login('f0000000-0000-0000-0000-000000000001');

SELECT is((SELECT count(*)::int FROM public.admin_fines(9201)), 2, 'admins see every fine for an event');
SELECT is(
  (SELECT student_id FROM public.admin_fines(p_search => 'ected')),
  'FINE-0004',
  'admins can search fines by name'
);
SELECT results_eq(
  'SELECT pending_count::int, pending_total FROM public.fine_totals(9201)',
  $$VALUES (2, 100.00::numeric)$$,
  'totals add up the pending fines'
);

-- Resolving -------------------------------------------------------------------

SELECT throws_ok(
  $$SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000002', 'paid')$$,
  'FINE_NOT_FOUND',
  'students who attended have no fine to resolve'
);

SELECT throws_ok(
  $$SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000003', 'pending', 0)$$,
  'FINE_INVALID_AMOUNT',
  'a pending fine cannot be adjusted to zero'
);

SELECT throws_ok(
  $$SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000003', 'pending', -5)$$,
  'FINE_INVALID_AMOUNT',
  'amounts cannot be negative'
);

SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000003', 'pending', 25, 'First offence');
SELECT results_eq(
  $$SELECT status, amount, adjusted, reason FROM public.admin_fines(9201) WHERE student_id = 'FINE-0003'$$,
  $$VALUES ('pending'::public.fine_status, 25.00::numeric, true, 'First offence')$$,
  'an adjustment changes the amount owed and keeps the reason'
);

-- No amount given: paying keeps the adjusted amount rather than the event's.
SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000003', 'paid', NULL, 'OR #1234');
UPDATE public.events SET fine_amount = 80 WHERE event_id = 9201;

SELECT results_eq(
  $$SELECT student_id, status, amount, amount_due FROM public.admin_fines(9201) ORDER BY student_id$$,
  $$VALUES ('FINE-0003', 'paid'::public.fine_status, 25.00::numeric, 0::numeric),
           ('FINE-0004', 'pending'::public.fine_status, 80.00::numeric, 80.00::numeric)$$,
  'paying keeps an adjusted amount, and a paid fine keeps it when the event''s fine changes; pending ones follow it'
);

SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000004', 'waived', NULL, 'Medical certificate');
SELECT results_eq(
  $$SELECT status, amount, amount_due, reason FROM public.admin_fines(9201) WHERE student_id = 'FINE-0004'$$,
  $$VALUES ('waived'::public.fine_status, 80.00::numeric, 0::numeric, 'Medical certificate')$$,
  'a waiver keeps the amount waived and owes nothing'
);

SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000004', 'pending', NULL, 'Certificate was forged');
SELECT results_eq(
  $$SELECT status, amount, adjusted FROM public.admin_fines(9201) WHERE student_id = 'FINE-0004'$$,
  $$VALUES ('pending'::public.fine_status, 80.00::numeric, false)$$,
  'reopening with no amount goes back to the event''s fine'
);

-- History ---------------------------------------------------------------------

SELECT results_eq(
  $$SELECT action, previous_status, status, amount, reason FROM public.fine_history_report
    WHERE event_id = 9201 AND user_id = 'f0000000-0000-0000-0000-000000000004' ORDER BY id$$,
  $$VALUES ('waived'::public.fine_action, 'pending'::public.fine_status, 'waived'::public.fine_status, 80.00::numeric, 'Medical certificate'),
           ('reopened'::public.fine_action, 'waived'::public.fine_status, 'pending'::public.fine_status, NULL::numeric, 'Certificate was forged')$$,
  'every change is logged with its reason'
);

SELECT is(
  (SELECT actor FROM public.fine_history_report WHERE user_id = 'f0000000-0000-0000-0000-000000000004' ORDER BY id LIMIT 1),
  'Ada Admin',
  'history records who made the change'
);

SELECT pg_temp.login('f0000000-0000-0000-0000-000000000003');
SELECT is(
  (SELECT count(*)::int FROM public.fine_history WHERE user_id <> 'f0000000-0000-0000-0000-000000000003'),
  0,
  'students cannot read other students'' fine history'
);
SELECT is(
  (SELECT count(*)::int FROM public.fine_overrides WHERE user_id <> 'f0000000-0000-0000-0000-000000000003'),
  0,
  'students cannot read other students'' overrides'
);

-- Attendance corrected after payment ------------------------------------------

SELECT pg_temp.login('f0000000-0000-0000-0000-000000000001');
SELECT public.set_attendance(9201, 'f0000000-0000-0000-0000-000000000003', 'present', 'Was at the event after all');

SELECT results_eq(
  $$SELECT status, liable FROM public.admin_fines(9201) WHERE student_id = 'FINE-0003'$$,
  $$VALUES ('paid'::public.fine_status, false)$$,
  'a paid fine stays listed, flagged as no longer owed, when attendance is corrected'
);

-- Deleting the event ----------------------------------------------------------

SELECT throws_ok(
  'SELECT public.delete_event_with_attendance(9201)',
  'EVENT_HAS_PAID_FINES',
  'events with paid fines cannot be deleted'
);

SELECT public.resolve_fine(9201, 'f0000000-0000-0000-0000-000000000003', 'waived', NULL, 'Refunded');
SELECT is(public.delete_event_with_attendance(9201), 3, 'once nothing is paid the event can be deleted');

RESET role;

SELECT is(
  (SELECT count(*)::int FROM public.fine_overrides WHERE event_id = 9201)
  + (SELECT count(*)::int FROM public.fine_history WHERE event_id = 9201),
  0,
  'its fines and their history go with it'
);

SELECT * FROM finish();
ROLLBACK;
