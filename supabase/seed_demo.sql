-- Écume : données de démonstration pour le jury de la Nuit de l'Info.
--
-- Contenu : 5 surfeurs fictifs, 60 sessions terminées réparties sur les 12 derniers mois et les
-- 6 spots, avec questionnaires et symptômes variés (certaines sessions sans questionnaire ou sans
-- déclaration, comme dans la vraie vie).
--
-- - Les dates sont calculées à partir d'aujourd'hui : le jeu reste « les 12 derniers mois » quel
--   que soit le jour où le script est lancé.
-- - Rejouable sans risque : identifiants fixes, rien n'est inséré deux fois, rien n'est supprimé.
-- - Les comptes fictifs ne peuvent pas se connecter (pas de mot de passe, compte suspendu,
--   adresses en @ecume.invalid). Ils n'existent que pour porter les sessions.
-- - Aucune donnée réelle n'est modifiée.
--
-- Pour tout retirer après la démo (sessions, questionnaires, symptômes et profils suivent
-- automatiquement) :
--
--   delete from auth.users
--   where id in (
--     'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002',
--     'd0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000004',
--     'd0000000-0000-4000-8000-000000000005'
--   );

-- 1. Les 5 surfeurs fictifs. Le profil et le rôle « surfer » sont créés par le déclencheur
--    d'inscription, comme pour un vrai compte.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, banned_until,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', s.id, 'authenticated', 'authenticated', s.email, '',
  now(), '2999-01-01'::timestamptz,
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('display_name', s.display_name, 'practice_type', s.practice_type, 'demo', true),
  now() - interval '13 months', now(), '', '', '', ''
from (values
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'demo.maite@ecume.invalid', 'Maïté', 'surf'),
  ('d0000000-0000-4000-8000-000000000002'::uuid, 'demo.yann@ecume.invalid', 'Yann', 'surf'),
  ('d0000000-0000-4000-8000-000000000003'::uuid, 'demo.ines@ecume.invalid', 'Inès', 'bodyboard'),
  ('d0000000-0000-4000-8000-000000000004'::uuid, 'demo.lucas@ecume.invalid', 'Lucas', 'kitesurf'),
  ('d0000000-0000-4000-8000-000000000005'::uuid, 'demo.chloe@ecume.invalid', 'Chloé', 'paddle')
) as s(id, email, display_name, practice_type)
on conflict (id) do nothing;

-- Filet de sécurité si le déclencheur n'a pas tourné, et spot favori de chacun.
insert into public.profiles (id, display_name, practice_type, favorite_spot_id)
select s.id, s.display_name, s.practice_type, sp.id
from (values
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'Maïté', 'surf', 'Biarritz Côte des Basques'),
  ('d0000000-0000-4000-8000-000000000002'::uuid, 'Yann', 'surf', 'La Torche'),
  ('d0000000-0000-4000-8000-000000000003'::uuid, 'Inès', 'bodyboard', 'Hossegor La Gravière'),
  ('d0000000-0000-4000-8000-000000000004'::uuid, 'Lucas', 'kitesurf', 'Lacanau Océan'),
  ('d0000000-0000-4000-8000-000000000005'::uuid, 'Chloé', 'paddle', 'Anglet Les Cavaliers')
) as s(id, display_name, practice_type, favorite_spot)
left join public.spots sp on sp.name = s.favorite_spot
on conflict (id) do update
  set display_name = excluded.display_name,
      practice_type = excluded.practice_type,
      favorite_spot_id = excluded.favorite_spot_id;

insert into public.user_roles (user_id, role)
select ('d0000000-0000-4000-8000-00000000000' || n)::uuid, 'surfer'
from generate_series(1, 5) as n
on conflict (user_id, role) do nothing;

-- 2. Les 60 sessions, leurs questionnaires et leurs symptômes.
--    Colonnes : n° ; surfeur ; spot ; il y a N jours ; heure et minute de début (heure de Paris) ;
--    durée en minutes ; produits ; baigneurs, pratiquants, bateaux de pêche, de loisir, voiliers ;
--    pollutions ; commentaire ; symptômes. « null » = non rempli.
with d (
  n, surfer, spot, days_ago, h, m, duration,
  products, swimmers, water_users, boats_fishing, boats_leisure, boats_sail, pollution, comment, symptoms
) as (values
  (1, 2, 'La Torche', 1, 8, 10, 150, array['maquillage','essence'], '0', '0', '0', '0', '0', array['aucune'], null, null::text[]),
  (2, 3, 'Lacanau Océan', 9, 10, 30, 90, array['aucun'], '1-5', '1-5', '0', '1-5', '1-5', array['hydrocarbures','mousse','dechets_plastiques'], 'Irisations en surface près du port', array['aucun']),
  (3, 4, 'Lacanau Océan', 14, 17, 0, 110, null::text[], null, null, null, null, null, null::text[], null, array['aucun']),
  (4, 5, 'Anglet Les Cavaliers', 21, 18, 30, 150, array['essence'], '0', '1-5', '0', '0', '1-5', array['aucune'], null, null::text[]),
  (5, 1, 'Biarritz Côte des Basques', 24, 17, 30, 60, array['cigarette'], '1-5', '6-20', '6-20', '6-20', '0', array['aucune'], null, array['aucun']),
  (6, 3, 'Biarritz Côte des Basques', 34, 18, 30, 110, array['aucun'], '1-5', '1-5', '0', '6-20', '0', array['odeur'], null, array['aucun']),
  (7, 4, 'Biarritz Grande Plage', 39, 7, 15, 95, array['aucun'], '6-20', '1-5', '0', '0', '0', array['mousse','hydrocarbures'], null, array['aucun']),
  (8, 5, 'Anglet Les Cavaliers', 45, 7, 0, 45, array['essence'], '0', '6-20', '1-5', '6-20', '1-5', array['aucune'], null, array['aucun']),
  (9, 1, 'Lacanau Océan', 50, 18, 45, 60, array['essence'], '1-5', '0', '1-5', '6-20', '1-5', array['aucune'], null, null::text[]),
  (10, 2, 'Hossegor La Gravière', 56, 17, 10, 150, array['maquillage'], '0', '1-5', '0', '1-5', '0', array['aucune'], null, array['aucun']),
  (11, 4, 'Lacanau Océan', 62, 8, 30, 120, array['aucun'], '0', '6-20', '0', '0', '0', array['mousse'], 'Irisations en surface près du port', array['aucun']),
  (12, 5, 'Anglet Les Cavaliers', 66, 10, 30, 45, array['parfum_deodorant','cigarette'], '0', '1-5', '0', '1-5', '0', array['aucune'], null, array['aucun']),
  (13, 1, 'Biarritz Côte des Basques', 75, 17, 15, 120, array['creme_solaire'], '6-20', '6-20', '0', '1-5', '1-5', array['eau_trouble','dechets_plastiques'], null, array['aucun']),
  (14, 2, 'Biarritz Grande Plage', 80, 16, 40, 150, array['essence'], '6-20', '6-20', '1-5', '1-5', '0', array['aucune'], null, null::text[]),
  (15, 3, 'La Torche', 84, 9, 0, 45, array['aucun'], '0', '1-5', '0', '0', '0', array['mousse'], 'Mousse blanche près de la digue', null::text[]),
  (16, 5, 'Anglet Les Cavaliers', 92, 7, 0, 60, array['cigarette'], '20+', '6-20', '0', '0', '0', array['aucune'], null, array['irritation_peau']),
  (17, 1, 'Lacanau Océan', 97, 17, 45, 60, array['aucun'], '20+', '1-5', '6-20', '0', '1-5', array['aucune'], null, array['gastro']),
  (18, 2, 'La Torche', 102, 17, 15, 45, array['creme_solaire','cigarette'], '1-5', '20+', '0', '0', '0', array['dechets_plastiques'], 'Beaucoup de plastique sur la laisse de mer', array['irritation_peau','otite']),
  (19, 3, 'Hossegor La Gravière', 109, 7, 45, 150, array['parfum_deodorant'], '0', '1-5', '6-20', '1-5', '1-5', array['dechets_plastiques'], null, array['aucun']),
  (20, 4, 'Biarritz Côte des Basques', 118, 16, 45, 150, array['creme_solaire','parfum_deodorant'], '20+', '20+', '0', '6-20', '6-20', array['odeur'], null, array['aucun']),
  (21, 1, 'Biarritz Côte des Basques', 122, 16, 15, 120, array['cigarette'], '0', '6-20', '0', '6-20', '6-20', array['aucune'], null, null::text[]),
  (22, 2, 'Biarritz Grande Plage', 130, 7, 45, 60, array['creme_hydratante','parfum_deodorant'], '6-20', '6-20', '0', '0', '0', array['hydrocarbures'], 'Odeur d''égout après la pluie', array['aucun']),
  (23, 3, 'La Torche', 133, 8, 0, 60, array['creme_hydratante'], '0', '1-5', '0', '6-20', '0', array['dechets_plastiques'], 'Irisations en surface près du port', null::text[]),
  (24, 4, 'Lacanau Océan', 141, 16, 40, 60, array['essence'], '6-20', '6-20', '0', '0', '0', array['eau_trouble'], null, array['otite']),
  (25, 5, 'Hossegor La Gravière', 144, 18, 0, 60, array['creme_solaire','creme_hydratante'], '1-5', '6-20', '0', '0', '1-5', array['aucune'], null, null::text[]),
  (26, 2, 'La Torche', 152, 8, 30, 90, array['creme_hydratante'], '1-5', '1-5', '6-20', '1-5', '0', array['aucune'], null, array['aucun']),
  (27, 3, 'Hossegor La Gravière', 159, 16, 15, 110, array['parfum_deodorant'], '1-5', '6-20', '0', '0', '0', array['aucune'], null, array['aucun']),
  (28, 4, 'Lacanau Océan', 164, 12, 10, 95, null::text[], null, null, null, null, null, null::text[], null, array['aucun']),
  (29, 5, 'Biarritz Grande Plage', 170, 17, 30, 45, array['creme_hydratante'], '0', '1-5', '0', '6-20', '1-5', array['eau_trouble','hydrocarbures','odeur'], null, array['aucun']),
  (30, 1, 'Biarritz Côte des Basques', 176, 17, 30, 120, array['cigarette'], '1-5', '6-20', '0', '1-5', '0', array['gros_dechets','eau_trouble'], null, null::text[]),
  (31, 3, 'Hossegor La Gravière', 180, 10, 30, 75, array['creme_solaire'], '6-20', '6-20', '1-5', '0', '0', array['aucune'], null, array['aucun']),
  (32, 4, 'Lacanau Océan', 190, 18, 45, 95, array['creme_hydratante'], '0', '1-5', '1-5', '0', '0', array['aucune'], null, array['aucun']),
  (33, 5, 'Anglet Les Cavaliers', 195, 12, 40, 110, array['creme_solaire'], '1-5', '1-5', '0', '1-5', '6-20', array['aucune'], null, array['aucun']),
  (34, 1, 'Anglet Les Cavaliers', 202, 18, 15, 95, array['parfum_deodorant','creme_hydratante'], '20+', '1-5', '1-5', '1-5', '6-20', array['aucune'], null, null::text[]),
  (35, 2, 'La Torche', 204, 10, 30, 150, array['creme_hydratante'], '6-20', '1-5', '1-5', '1-5', '0', array['aucune'], null, array['aucun']),
  (36, 4, 'Lacanau Océan', 214, 9, 45, 60, array['aucun'], '0', '6-20', '0', '1-5', '6-20', array['aucune'], null, array['aucun']),
  (37, 5, 'Biarritz Grande Plage', 220, 9, 30, 60, array['cigarette'], '6-20', '0', '1-5', '0', '6-20', array['eau_trouble','hydrocarbures','gros_dechets'], null, array['aucun']),
  (38, 1, 'Biarritz Côte des Basques', 225, 8, 15, 90, array['parfum_deodorant','creme_solaire'], '0', '1-5', '1-5', '1-5', '0', array['dechets_plastiques','eau_trouble','odeur'], null, array['irritation_peau']),
  (39, 2, 'Lacanau Océan', 231, 18, 0, 75, array['creme_hydratante'], '1-5', '1-5', '0', '1-5', '0', array['aucune'], null, null::text[]),
  (40, 3, 'Hossegor La Gravière', 237, 9, 45, 90, array['maquillage'], '6-20', '6-20', '0', '0', '1-5', array['aucune'], null, array['aucun']),
  (41, 5, 'Anglet Les Cavaliers', 243, 7, 45, 150, array['creme_solaire','maquillage'], '1-5', '6-20', '1-5', '6-20', '1-5', array['aucune'], null, array['aucun']),
  (42, 1, 'Biarritz Côte des Basques', 246, 18, 40, 60, array['maquillage','essence'], '0', '0', '0', '0', '6-20', array['dechets_plastiques'], 'Mousse blanche près de la digue', array['otite']),
  (43, 2, 'Biarritz Côte des Basques', 254, 12, 30, 75, array['aucun'], '1-5', '1-5', '1-5', '0', '0', array['aucune'], null, array['aucun']),
  (44, 3, 'Biarritz Grande Plage', 258, 17, 30, 150, array['aucun'], '0', '6-20', '0', '1-5', '1-5', array['mousse'], null, array['otite','irritation_peau']),
  (45, 4, 'Lacanau Océan', 268, 10, 40, 60, array['creme_solaire'], '1-5', '20+', '0', '0', '1-5', array['aucune'], null, array['aucun']),
  (46, 1, 'Biarritz Côte des Basques', 272, 9, 0, 75, array['essence','creme_solaire'], '1-5', '0', '6-20', '6-20', '1-5', array['aucune'], null, null::text[]),
  (47, 2, 'Lacanau Océan', 280, 7, 10, 120, array['creme_solaire','creme_hydratante'], '0', '6-20', '0', '0', '0', array['mousse','dechets_plastiques'], null, array['gastro']),
  (48, 3, 'Hossegor La Gravière', 283, 18, 0, 75, array['creme_solaire','maquillage'], '0', '1-5', '1-5', '0', '0', array['aucune'], null, array['aucun']),
  (49, 4, 'Lacanau Océan', 289, 7, 15, 60, array['essence','parfum_deodorant'], '1-5', '6-20', '1-5', '0', '0', array['aucune'], null, array['irritation_peau']),
  (50, 5, 'Biarritz Côte des Basques', 297, 16, 40, 95, array['cigarette'], '1-5', '6-20', '6-20', '0', '1-5', array['gros_dechets'], 'Beaucoup de plastique sur la laisse de mer', array['otite','gastro']),
  (51, 2, 'La Torche', 304, 18, 10, 150, null::text[], null, null, null, null, null, null::text[], null, array['irritation_peau']),
  (52, 3, 'Hossegor La Gravière', 308, 12, 0, 120, array['aucun'], '1-5', '1-5', '0', '0', '0', array['aucune'], null, null::text[]),
  (53, 4, 'La Torche', 315, 18, 30, 90, array['aucun'], '0', '1-5', '0', '1-5', '0', array['aucune'], null, array['aucun']),
  (54, 5, 'Anglet Les Cavaliers', 321, 16, 10, 60, array['cigarette'], '0', '1-5', '6-20', '0', '0', array['aucune'], null, array['aucun']),
  (55, 1, 'Biarritz Côte des Basques', 327, 12, 0, 75, array['aucun'], '0', '20+', '1-5', '1-5', '0', array['aucune'], null, array['aucun']),
  (56, 3, 'Hossegor La Gravière', 334, 12, 30, 75, null::text[], null, null, null, null, null, null::text[], null, array['aucun']),
  (57, 4, 'Lacanau Océan', 340, 16, 15, 110, array['maquillage','cigarette'], '20+', '6-20', '1-5', '1-5', '0', array['aucune'], null, null::text[]),
  (58, 5, 'Anglet Les Cavaliers', 342, 10, 10, 120, array['maquillage'], '0', '1-5', '6-20', '0', '0', array['aucune'], null, array['aucun']),
  (59, 1, 'Biarritz Grande Plage', 352, 8, 30, 75, array['aucun'], '1-5', '1-5', '1-5', '1-5', '0', array['odeur'], null, null::text[]),
  (60, 2, 'La Torche', 357, 9, 0, 60, array['creme_solaire'], '1-5', '20+', '1-5', '0', '0', array['aucune'], null, array['aucun'])
),
timed as (
  select
    d.*,
    ('d1000000-0000-4000-8000-' || lpad(d.n::text, 12, '0'))::uuid as session_id,
    sp.id as spot_id,
    sp.city,
    (date_trunc('day', now() at time zone 'Europe/Paris')
      - make_interval(days => d.days_ago)
      + make_interval(hours => d.h, mins => d.m)) at time zone 'Europe/Paris' as started_at
  from d
  join public.spots sp on sp.name = d.spot
),
new_sessions as (
  insert into public.sessions (id, user_id, spot_id, city, started_at, ended_at, duration_minutes, status)
  select
    t.session_id,
    ('d0000000-0000-4000-8000-00000000000' || t.surfer)::uuid,
    t.spot_id, t.city, t.started_at,
    t.started_at + make_interval(mins => t.duration),
    t.duration, 'completed'
  from timed t
  on conflict (id) do nothing
  returning id
),
new_reports as (
  insert into public.session_reports (
    session_id, products, swimmers_level, water_users_level, boats_fishing_level,
    boats_leisure_level, boats_sail_level, pollution, comment
  )
  select
    t.session_id, t.products, t.swimmers, t.water_users, t.boats_fishing, t.boats_leisure,
    t.boats_sail, t.pollution, t.comment
  from timed t
  where t.pollution is not null
  on conflict (session_id) do nothing
  returning id
)
insert into public.session_symptoms (session_id, symptoms, reported_at)
select t.session_id, t.symptoms, least(t.started_at + make_interval(mins => t.duration) + interval '1 day', now())
from timed t
where t.symptoms is not null
on conflict (session_id) do nothing;
