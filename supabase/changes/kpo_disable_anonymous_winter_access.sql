grant execute on function public.kpo_winter_choices(), public.kpo_winter_reserve(text,text,date) to authenticated;
grant execute on function kpo_winter_read.choices(), kpo_winter_read.reserve(text,text,date) to authenticated;
revoke execute on function public.kpo_winter_choices(), public.kpo_winter_reserve(text,text,date) from public, anon;
revoke execute on function kpo_winter_read.choices(), kpo_winter_read.reserve(text,text,date) from public, anon;
