-- Supabase API roles need explicit table privileges before RLS policies can evaluate.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on table
  public.profiles,
  public.user_settings,
  public.accounts,
  public.categories,
  public.transactions,
  public.documents,
  public.tasks,
  public.notes,
  public.events,
  public.family_members,
  public.app_config
to authenticated;

revoke all on table
  public.profiles,
  public.user_settings,
  public.accounts,
  public.categories,
  public.transactions,
  public.documents,
  public.tasks,
  public.notes,
  public.events,
  public.family_members,
  public.app_config
from anon;
