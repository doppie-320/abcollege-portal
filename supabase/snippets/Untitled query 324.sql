insert into private.mfa_sessions (session_id, user_id)
select s.id, s.user_id
from auth.sessions s
join auth.users u on u.id = s.user_id
where u.email = 'admin@test.local'
on conflict (session_id) do update
  set verified_at = now(), expires_at = now() + interval '7 days';