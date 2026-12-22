-- Applied 23 December 2026; preserve existing proposals and bookings.
set lock_timeout = '5s';
revoke execute on function public.kpo_winter_propose(text,text) from public, anon;
revoke execute on function kpo_winter_read.propose(text,text) from public, anon;
notify pgrst, 'reload schema';
