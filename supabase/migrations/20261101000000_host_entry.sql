-- The organizer may play in their own tournament. Their entry is recognised by participants.user_id =
-- tournaments.owner_id (the site then shows the "CEO" mark), so nobody may link an entry to another
-- person's account: a signed-in user can create an entry only for themselves or with no account at all.
-- Self-registration (register_for_tournament) already stores auth.uid(); organizers adding players by
-- hand insert user_id null, or their own id when they tick "This is me".
-- Changing user_id later is already refused by guard_participant_change.

create or replace function public.guard_participant_account() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.user_id is not null and auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'An entry can only be linked to your own account.' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists participants_account_guard on public.participants;
create trigger participants_account_guard
  before insert on public.participants
  for each row execute function public.guard_participant_account();
