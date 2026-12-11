-- Fines for missed events.
--
-- A student owes an event's fine when all of these hold:
--   - the event takes attendance, has a fine, and its check-in has closed;
--   - they are an approved student whose account existed before check-in
--     closed (nobody is fined for an event that happened before they joined);
--   - their course and year level aren't exempt for that event (by default
--     nobody is, so everyone must attend);
--   - they have no attendance record, or a rejected one.
--
-- Fines are worked out from attendance when they are read rather than stored
-- ahead of time, so correcting attendance, the fine amount or the exemptions
-- takes effect at once and no scheduled job is needed. Only what an admin
-- decides is stored: fine_overrides holds one row per fine an admin adjusted,
-- marked paid or waived, with the reason, and fine_history logs every change
-- to it. Payments happen outside the site; admins record them here.
--
-- Students read their own fines with my_fines(). Only admins can list,
-- resolve or configure fines. Errors are raised with a stable code as the
-- message (FINE_*) and a readable hint for the UI.

-- Events ----------------------------------------------------------------------

-- What each absent student owes. 0 = the event doesn't fine anyone.
ALTER TABLE "public"."events"
  ADD COLUMN IF NOT EXISTS "fine_amount" numeric(10, 2) NOT NULL DEFAULT 0;

ALTER TABLE "public"."events"
  DROP CONSTRAINT IF EXISTS "events_fine_amount_valid";

ALTER TABLE "public"."events"
  ADD CONSTRAINT "events_fine_amount_valid" CHECK (fine_amount >= 0);

-- Courses and year levels that don't have to attend an event. A student is
-- exempt if either their course or their year level is listed. Exemptions are
-- stored rather than requirements so a course added later is required by default.
CREATE TABLE "public"."event_fine_exempt_courses" (
  "event_id"  bigint NOT NULL,
  "course_id" bigint NOT NULL,
  CONSTRAINT "event_fine_exempt_courses_pkey" PRIMARY KEY (event_id, course_id),
  CONSTRAINT "event_fine_exempt_courses_event_id_fkey" FOREIGN KEY (event_id) REFERENCES public.events(event_id) ON DELETE CASCADE,
  CONSTRAINT "event_fine_exempt_courses_course_id_fkey" FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE
);

CREATE TABLE "public"."event_fine_exempt_yearlevels" (
  "event_id"     bigint NOT NULL,
  "yearlevel_id" bigint NOT NULL,
  CONSTRAINT "event_fine_exempt_yearlevels_pkey" PRIMARY KEY (event_id, yearlevel_id),
  CONSTRAINT "event_fine_exempt_yearlevels_event_id_fkey" FOREIGN KEY (event_id) REFERENCES public.events(event_id) ON DELETE CASCADE,
  CONSTRAINT "event_fine_exempt_yearlevels_yearlevel_id_fkey" FOREIGN KEY (yearlevel_id) REFERENCES public.yearlevels(id) ON DELETE CASCADE
);

ALTER TABLE "public"."event_fine_exempt_courses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."event_fine_exempt_yearlevels" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read course exemptions" ON "public"."event_fine_exempt_courses"
  FOR SELECT
  TO "authenticated"
  USING ((SELECT public.is_admin()));

CREATE POLICY "Admins can read year level exemptions" ON "public"."event_fine_exempt_yearlevels"
  FOR SELECT
  TO "authenticated"
  USING ((SELECT public.is_admin()));

-- Written only by set_event_fines().
REVOKE ALL ON TABLE "public"."event_fine_exempt_courses" FROM "anon", "authenticated";
REVOKE ALL ON TABLE "public"."event_fine_exempt_yearlevels" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."event_fine_exempt_courses" TO "authenticated";
GRANT SELECT ON TABLE "public"."event_fine_exempt_yearlevels" TO "authenticated";

-- Overrides -------------------------------------------------------------------

CREATE TYPE "public"."fine_status" AS ENUM (
  'pending', -- still owed
  'paid',    -- an admin recorded the payment
  'waived'   -- an admin cancelled it
);

-- An admin's decision about one student's fine for one event. Fines with no
-- row here are pending at the event's fine_amount.
CREATE TABLE "public"."fine_overrides" (
  "event_id"   bigint                   NOT NULL,
  "user_id"    uuid                     NOT NULL,
  "status"     public.fine_status       NOT NULL DEFAULT 'pending',
  -- The adjusted amount; null follows the event's fine_amount. Always set once
  -- paid or waived, so later changes to the event don't rewrite settled fines.
  "amount"     numeric(10, 2),
  "reason"     text,
  "updated_by" uuid,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "fine_overrides_pkey" PRIMARY KEY (event_id, user_id),
  -- Losing a payment record must be deliberate; see delete_event_with_attendance().
  CONSTRAINT "fine_overrides_event_id_fkey" FOREIGN KEY (event_id) REFERENCES public.events(event_id) ON DELETE RESTRICT,
  CONSTRAINT "fine_overrides_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  CONSTRAINT "fine_overrides_updated_by_fkey" FOREIGN KEY (updated_by) REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT "fine_overrides_amount_valid" CHECK (amount >= 0),
  CONSTRAINT "fine_overrides_settled_amount" CHECK (status = 'pending' OR amount IS NOT NULL)
);

CREATE INDEX "fine_overrides_user_id_idx" ON "public"."fine_overrides" (user_id);

ALTER TABLE "public"."fine_overrides" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own or admin fine overrides are readable" ON "public"."fine_overrides"
  FOR SELECT
  TO "authenticated"
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

-- Written only by resolve_fine().
REVOKE ALL ON TABLE "public"."fine_overrides" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."fine_overrides" TO "authenticated";

-- History ---------------------------------------------------------------------

CREATE TYPE "public"."fine_action" AS ENUM (
  'adjusted', -- the amount or reason changed, the status didn't
  'paid',
  'waived',
  'reopened'  -- a paid or waived fine went back to pending
);

-- Every change to fine_overrides, written by a trigger so nothing can skip it.
CREATE TABLE "public"."fine_history" (
  "id"              bigint                   GENERATED ALWAYS AS IDENTITY,
  "event_id"        bigint                   NOT NULL,
  "user_id"         uuid                     NOT NULL,
  "action"          public.fine_action       NOT NULL,
  "status"          public.fine_status       NOT NULL,
  -- After this change; null follows the event's fine_amount.
  "amount"          numeric(10, 2),
  "previous_status" public.fine_status       NOT NULL,
  "previous_amount" numeric(10, 2),
  "reason"          text,
  "actor"           uuid,
  "happened_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "fine_history_pkey" PRIMARY KEY (id),
  CONSTRAINT "fine_history_event_id_fkey" FOREIGN KEY (event_id) REFERENCES public.events(event_id) ON DELETE CASCADE,
  CONSTRAINT "fine_history_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  CONSTRAINT "fine_history_actor_fkey" FOREIGN KEY (actor) REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE INDEX "fine_history_event_user_idx" ON "public"."fine_history" (event_id, user_id, happened_at);
CREATE INDEX "fine_history_user_id_idx" ON "public"."fine_history" (user_id);

ALTER TABLE "public"."fine_history" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own or admin fine history is readable" ON "public"."fine_history"
  FOR SELECT
  TO "authenticated"
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_admin()));

REVOKE ALL ON TABLE "public"."fine_history" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."fine_history" TO "authenticated";

CREATE OR REPLACE FUNCTION private.log_fine_change ()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  previous_status public.fine_status := case when tg_op = 'INSERT' then 'pending' else old.status end;
  previous_amount numeric(10, 2) := case when tg_op = 'INSERT' then null else old.amount end;
begin
  insert into public.fine_history (
    event_id, user_id, action, status, amount, previous_status, previous_amount, reason, actor, happened_at
  )
  values (
    new.event_id,
    new.user_id,
    case
      when new.status = previous_status then 'adjusted'
      when new.status = 'pending' then 'reopened'
      else new.status::text
    end::public.fine_action,
    new.status,
    new.amount,
    previous_status,
    previous_amount,
    new.reason,
    new.updated_by,
    new.updated_at
  );

  return null;
end;
$function$;

REVOKE ALL ON FUNCTION private.log_fine_change() FROM PUBLIC, "anon", "authenticated";

CREATE TRIGGER "fine_history_log"
  AFTER INSERT OR UPDATE ON "public"."fine_overrides"
  FOR EACH ROW
  EXECUTE FUNCTION private.log_fine_change();

-- Ledger ----------------------------------------------------------------------

-- Every fine, worked out from attendance and the overrides. In "private" so
-- the API never exposes it; the SECURITY DEFINER functions below read it and
-- decide who sees what.
--
-- A fine an admin marked paid stays listed even if the student stops owing it
-- (their attendance was corrected to present, or their course was exempted),
-- with liable = false, so the money taken is never lost from view.
CREATE OR REPLACE VIEW private.fine_ledger AS
WITH fined_events AS (
  select
    e.event_id,
    e.event_name,
    e.event_start,
    e.fine_amount,
    coalesce(e.check_in_closes_at, e.event_end) as closed_at
  from public.events e
  where e.takes_attendance
    and coalesce(e.check_in_closes_at, e.event_end) < now()
    and (e.fine_amount > 0 or exists (select 1 from public.fine_overrides o where o.event_id = e.event_id))
),
approved_students as (
  select s.id as user_id, s.course, s.year_level, u.created_at
  from public.students s
  join public.users u on u.id = s.id
  where exists (
    select 1 from public.user_requests r
    where r.user_id = s.id and r.request_status = 'accept'
  )
),
liable as (
  select e.event_id, st.user_id
  from fined_events e
  join approved_students st on st.created_at < e.closed_at
  left join public.attendance a on a.event_id = e.event_id and a.user_id = st.user_id
  where a.status is distinct from 'present'
    and not exists (
      select 1 from public.event_fine_exempt_courses x
      where x.event_id = e.event_id and x.course_id = st.course
    )
    and not exists (
      select 1 from public.event_fine_exempt_yearlevels x
      where x.event_id = e.event_id and x.yearlevel_id = st.year_level
    )
),
candidates as (
  select l.event_id, l.user_id, true as liable from liable l
  union all
  select o.event_id, o.user_id, false
  from public.fine_overrides o
  where o.status = 'paid'
    and not exists (select 1 from liable l where l.event_id = o.event_id and l.user_id = o.user_id)
)
select
  c.event_id,
  e.event_name,
  e.event_start,
  coalesce(e.check_in_closes_at, e.event_end) as closed_at,
  e.fine_amount as event_amount,
  c.user_id,
  s.student_id,
  u.first_name,
  u.last_name,
  co.short_name as course,
  y.name as year_level,
  -- Null when they never checked in.
  a.status as attendance_status,
  c.liable,
  coalesce(o.status, 'pending') as status,
  coalesce(o.amount, e.fine_amount) as amount,
  (o.amount is not null and o.amount <> e.fine_amount) as adjusted,
  case when coalesce(o.status, 'pending') = 'pending' then coalesce(o.amount, e.fine_amount) else 0 end as amount_due,
  o.reason,
  nullif(trim(concat_ws(' ', r.first_name, r.last_name)), '') as updated_by,
  o.updated_at
from candidates c
join public.events e on e.event_id = c.event_id
join public.users u on u.id = c.user_id
left join public.students s on s.id = c.user_id
left join public.courses co on co.id = s.course
left join public.yearlevels y on y.id = s.year_level
left join public.attendance a on a.event_id = c.event_id and a.user_id = c.user_id
left join public.fine_overrides o on o.event_id = c.event_id and o.user_id = c.user_id
left join public.users r on r.id = o.updated_by
-- An unadjusted fine on an event without one isn't a fine; a waived one stays
-- listed so the waiver can be seen.
where not c.liable
   or coalesce(o.amount, e.fine_amount) > 0
   or o.status = 'waived';

REVOKE ALL ON TABLE private.fine_ledger FROM PUBLIC, "anon", "authenticated";

-- Student ---------------------------------------------------------------------

-- The caller's own fines, newest event first.
CREATE OR REPLACE FUNCTION public.my_fines()
  RETURNS TABLE (
    event_id          bigint,
    event_name        text,
    event_start       timestamp with time zone,
    attendance_status public.attendance_status,
    liable            boolean,
    status            public.fine_status,
    amount            numeric,
    adjusted          boolean,
    amount_due        numeric,
    reason            text,
    updated_at        timestamp with time zone
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select
    f.event_id, f.event_name, f.event_start, f.attendance_status, f.liable,
    f.status, f.amount, f.adjusted, f.amount_due, f.reason, f.updated_at
  from private.fine_ledger f
  where f.user_id = (select auth.uid())
  order by f.event_start desc, f.event_id;
$function$;

REVOKE ALL ON FUNCTION public.my_fines() FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION public.my_fines() TO "authenticated";

-- Admin -----------------------------------------------------------------------

-- One page of fines, newest event first, then by name. total_count is how many
-- rows match before paging. Non-admins get no rows.
CREATE OR REPLACE FUNCTION public.admin_fines(
  p_event_id bigint DEFAULT NULL,
  p_status public.fine_status DEFAULT NULL,
  p_search text DEFAULT NULL,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
  RETURNS TABLE (
    event_id          bigint,
    event_name        text,
    event_start       timestamp with time zone,
    event_amount      numeric,
    user_id           uuid,
    student_id        text,
    first_name        text,
    last_name         text,
    course            text,
    year_level        text,
    attendance_status public.attendance_status,
    liable            boolean,
    status            public.fine_status,
    amount            numeric,
    adjusted          boolean,
    amount_due        numeric,
    reason            text,
    updated_by        text,
    updated_at        timestamp with time zone,
    total_count       bigint
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  with needle as (
    -- Escape LIKE wildcards so a search for "50%" or "a_b" is taken literally.
    select nullif(
      replace(replace(replace(btrim(coalesce(p_search, '')), '\', '\\'), '%', '\%'), '_', '\_'),
      ''
    ) as pattern
  )
  select
    f.event_id, f.event_name, f.event_start, f.event_amount, f.user_id, f.student_id,
    f.first_name, f.last_name, f.course, f.year_level, f.attendance_status, f.liable,
    f.status, f.amount, f.adjusted, f.amount_due, f.reason, f.updated_by, f.updated_at,
    count(*) over () as total_count
  from private.fine_ledger f
  cross join needle n
  where (select public.is_admin())
    and (p_event_id is null or f.event_id = p_event_id)
    and (p_status is null or f.status = p_status)
    and (
      n.pattern is null
      or concat_ws(' ', f.first_name, f.last_name, f.student_id, f.course, f.year_level, f.event_name)
        ilike '%' || n.pattern || '%'
    )
  order by f.event_start desc, f.event_id, f.last_name, f.first_name, f.user_id
  limit least(greatest(coalesce(p_limit, 20), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$function$;

REVOKE ALL ON FUNCTION public.admin_fines(bigint, public.fine_status, text, integer, integer) FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION public.admin_fines(bigint, public.fine_status, text, integer, integer) TO "authenticated";

-- Counts and totals per status, for one event or all of them. Zero for non-admins.
CREATE OR REPLACE FUNCTION public.fine_totals(
  p_event_id bigint DEFAULT NULL
)
  RETURNS TABLE (
    pending_count bigint,
    pending_total numeric,
    paid_count    bigint,
    paid_total    numeric,
    waived_count  bigint,
    waived_total  numeric
  )
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select
    count(*) filter (where f.status = 'pending'),
    coalesce(sum(f.amount) filter (where f.status = 'pending'), 0),
    count(*) filter (where f.status = 'paid'),
    coalesce(sum(f.amount) filter (where f.status = 'paid'), 0),
    count(*) filter (where f.status = 'waived'),
    coalesce(sum(f.amount) filter (where f.status = 'waived'), 0)
  from private.fine_ledger f
  where (select public.is_admin())
    and (p_event_id is null or f.event_id = p_event_id);
$function$;

REVOKE ALL ON FUNCTION public.fine_totals(bigint) FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION public.fine_totals(bigint) TO "authenticated";

-- Admin: set a fine's status and amount, with an optional reason.
--   p_status  pending (still owed), paid or waived.
--   p_amount  the fine's amount. When null, a pending fine follows the
--             event's fine_amount, and a paid or waived one keeps the amount
--             it has now (adjusted or not). Paid and waived fines save their
--             amount, so later changes to the event leave them alone.
-- Clearing a fine is a waiver, so a pending fine can't be set to zero.
CREATE OR REPLACE FUNCTION public.resolve_fine(
  p_event_id bigint,
  p_user_id uuid,
  p_status public.fine_status,
  p_amount numeric DEFAULT NULL,
  p_reason text DEFAULT NULL
)
  RETURNS public.fine_overrides
  LANGUAGE plpgsql
  VOLATILE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  event_amount numeric(10, 2);
  current_amount numeric(10, 2);
  effective numeric(10, 2);
  result public.fine_overrides;
begin
  if not public.is_admin() then
    raise exception 'FINE_NOT_ADMIN' using hint = 'Only admins can change fines.';
  end if;

  if p_status is null then
    raise exception 'FINE_INVALID_STATUS' using hint = 'Pick pending, paid or waived.';
  end if;

  if p_amount is not null and (p_amount < 0 or p_amount <> round(p_amount, 2) or p_amount >= 100000000) then
    raise exception 'FINE_INVALID_AMOUNT' using hint = 'Enter an amount of zero or more, with at most two decimal places.';
  end if;

  -- Lock the event so its fine_amount can't change under the snapshot below.
  select e.fine_amount into event_amount from public.events e where e.event_id = p_event_id for share;

  select f.amount into current_amount
  from private.fine_ledger f
  where f.event_id = p_event_id and f.user_id = p_user_id;

  if not found then
    raise exception 'FINE_NOT_FOUND' using hint = 'This student doesn''t have a fine for this event.';
  end if;

  effective := coalesce(p_amount, case when p_status = 'pending' then event_amount else current_amount end);

  if p_status = 'pending' and effective = 0 then
    raise exception 'FINE_INVALID_AMOUNT' using hint = 'A pending fine needs an amount. To clear it, waive it instead.';
  end if;

  insert into public.fine_overrides as o (event_id, user_id, status, amount, reason, updated_by, updated_at)
  values (
    p_event_id,
    p_user_id,
    p_status,
    case when p_status = 'pending' then p_amount else effective end,
    nullif(btrim(p_reason), ''),
    auth.uid(),
    now()
  )
  on conflict (event_id, user_id) do update
    set status = excluded.status,
        amount = excluded.amount,
        reason = excluded.reason,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at
  returning * into result;

  return result;
end;
$function$;

REVOKE ALL ON FUNCTION public.resolve_fine(bigint, uuid, public.fine_status, numeric, text) FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION public.resolve_fine(bigint, uuid, public.fine_status, numeric, text) TO "authenticated";

-- Admin: an event's fine amount and the courses and year levels that are
-- exempt from it, replaced in one go.
CREATE OR REPLACE FUNCTION public.set_event_fines(
  p_event_id bigint,
  p_fine_amount numeric,
  p_exempt_course_ids bigint[] DEFAULT '{}',
  p_exempt_yearlevel_ids bigint[] DEFAULT '{}'
)
  RETURNS void
  LANGUAGE plpgsql
  VOLATILE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if not public.is_admin() then
    raise exception 'FINE_NOT_ADMIN' using hint = 'Only admins can change fines.';
  end if;

  if p_fine_amount is null or p_fine_amount < 0 or p_fine_amount <> round(p_fine_amount, 2) or p_fine_amount >= 100000000 then
    raise exception 'FINE_INVALID_AMOUNT' using hint = 'Enter an amount of zero or more, with at most two decimal places.';
  end if;

  update public.events set fine_amount = p_fine_amount where event_id = p_event_id;
  if not found then
    raise exception 'FINE_EVENT_NOT_FOUND' using hint = 'This event no longer exists.';
  end if;

  delete from public.event_fine_exempt_courses
  where event_id = p_event_id and course_id <> all (coalesce(p_exempt_course_ids, '{}'));

  insert into public.event_fine_exempt_courses (event_id, course_id)
  select p_event_id, c.id from public.courses c
  where c.id = any (coalesce(p_exempt_course_ids, '{}'))
  on conflict do nothing;

  delete from public.event_fine_exempt_yearlevels
  where event_id = p_event_id and yearlevel_id <> all (coalesce(p_exempt_yearlevel_ids, '{}'));

  insert into public.event_fine_exempt_yearlevels (event_id, yearlevel_id)
  select p_event_id, y.id from public.yearlevels y
  where y.id = any (coalesce(p_exempt_yearlevel_ids, '{}'))
  on conflict do nothing;
end;
$function$;

REVOKE ALL ON FUNCTION public.set_event_fines(bigint, numeric, bigint[], bigint[]) FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION public.set_event_fines(bigint, numeric, bigint[], bigint[]) TO "authenticated";

-- History with the actor's name, for the admin fines page. Runs with the
-- caller's permissions, so the policy above still applies.
CREATE OR REPLACE VIEW "public"."fine_history_report"
  WITH (security_invoker = true)
  AS
  SELECT
    h.id,
    h.event_id,
    h.user_id,
    h.action,
    h.status,
    h.amount,
    h.previous_status,
    h.previous_amount,
    h.reason,
    nullif(trim(concat_ws(' ', r.first_name, r.last_name)), '') AS actor,
    h.happened_at
  FROM public.fine_history h
  LEFT JOIN public.users r ON r.id = h.actor;

REVOKE ALL ON TABLE "public"."fine_history_report" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."fine_history_report" TO "authenticated";

-- Deleting events -------------------------------------------------------------

-- Same as before, but an event's fine decisions go with it, and an event with
-- paid fines can't be deleted at all: that money was collected, and the record
-- of it must not vanish with the event.
--
-- Now SECURITY DEFINER, because clients can't delete fine_overrides; it checks
-- for an admin itself before touching anything.
CREATE OR REPLACE FUNCTION public.delete_event_with_attendance (
  p_event_id bigint
)
  RETURNS integer -- attendance records removed
  LANGUAGE plpgsql
  VOLATILE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  removed integer;
begin
  if not public.is_admin() then
    raise exception 'EVENT_NOT_ADMIN' using hint = 'Only admins can delete events.';
  end if;

  -- Lock the event first: a scan landing between the two deletes waits on
  -- this lock, then fails its foreign key check instead of blocking the delete.
  perform 1 from public.events where event_id = p_event_id for update;
  if not found then
    raise exception 'EVENT_NOT_FOUND' using hint = 'This event no longer exists.';
  end if;

  if exists (select 1 from public.fine_overrides where event_id = p_event_id and status = 'paid') then
    raise exception 'EVENT_HAS_PAID_FINES' using hint = 'Students have paid fines for this event. Waive or reopen those fines first.';
  end if;

  delete from public.attendance where event_id = p_event_id;
  get diagnostics removed = row_count;

  -- Their history goes with the event (fine_history cascades).
  delete from public.fine_overrides where event_id = p_event_id;

  delete from public.events where event_id = p_event_id;

  return removed;
end;
$function$;

REVOKE ALL ON FUNCTION public.delete_event_with_attendance(bigint) FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION public.delete_event_with_attendance(bigint) TO "authenticated";
