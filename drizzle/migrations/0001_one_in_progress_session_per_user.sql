create unique index if not exists sessions_one_in_progress_per_user
  on public.sessions (user_id)
  where status = 'in_progress';