SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.delete_expired_rejects()
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public', 'auth'
  AS $function$
begin
  delete from auth.users
  where id in (
    select user_id
    from public.user_requests
    -- Offending line, old function checked for 'rejected'
    where request_status = 'reject'
      and reject_date < now() - interval '7 days'
  );
end;
$function$;

