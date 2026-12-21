-- ============================================================
-- BLACKOUT MOTOS - Fotos e videos na ficha "Compramos sua moto"
-- ============================================================
--
-- O cliente anexa fotos e videos na propria ficha do site, e a
-- loja ve tudo em "Motos oferecidas".
--
-- Os arquivos ficam num balde FECHADO: pode ter foto do
-- documento, com nome e CPF. O visitante so consegue MANDAR
-- arquivo, nunca ver, listar, trocar ou apagar. Quem ve e a
-- loja, com login.
--
-- Como o visitante nao tem login, ele so manda arquivo para uma
-- pasta aberta para ele (um "envio"), com nome impossivel de
-- adivinhar, por 2 horas e com limite de arquivos.
--
-- Nao mexe em caixa, estoque nem vendas, e nao altera as fichas
-- que ja chegaram.
--
-- Rode este arquivo inteiro no SQL Editor do Supabase.
-- Pode rodar mais de uma vez sem quebrar nada.
-- ============================================================

-- ------------------------------------------------------------
-- 1. OS ENVIOS (uma pasta por cliente)
-- ------------------------------------------------------------

create table if not exists public.motos_oferecidas_envios (
  id         uuid primary key default gen_random_uuid(),
  criado_em  timestamptz not null default now()
);

create index if not exists motos_oferecidas_envios_criado
  on public.motos_oferecidas_envios (criado_em);

alter table public.motos_oferecidas_envios enable row level security;

drop policy if exists "envios so com login" on public.motos_oferecidas_envios;

create policy "envios so com login"
  on public.motos_oferecidas_envios
  for all to authenticated
  using (true) with check (true);

alter table public.motos_oferecidas
  add column if not exists envio_id uuid
    references public.motos_oferecidas_envios (id) on delete set null;

alter table public.motos_oferecidas
  add column if not exists anexos text[] not null default '{}';

-- ------------------------------------------------------------
-- 2. O BALDE, FECHADO
-- ------------------------------------------------------------

insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values (
  'motos-oferecidas', 'motos-oferecidas', false,
  104857600,  -- 100 MB por arquivo
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
    'video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ------------------------------------------------------------
-- 3. ABRIR UM ENVIO
--
--    No maximo 60 por hora no site inteiro: e muito mais do que
--    a loja recebe, e impede um robo de encher o balde. Passou
--    disso, a ficha continua funcionando, so sem anexo.
-- ------------------------------------------------------------

create or replace function public.abrir_envio_moto()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if (
    select count(*) from public.motos_oferecidas_envios
    where criado_em > now() - interval '1 hour'
  ) >= 60 then
    raise exception 'muitos envios agora';
  end if;

  insert into public.motos_oferecidas_envios default values
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.abrir_envio_moto() from public;
grant execute on function public.abrir_envio_moto() to anon, authenticated;

-- ------------------------------------------------------------
-- 4. QUEM PODE MANDAR O QUE
-- ------------------------------------------------------------

create or replace function public.pode_anexar_moto(p_caminho text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_pasta text := split_part(p_caminho, '/', 1);
begin
  if p_caminho !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-z-]{8,60}\.(jpg|png|webp|heic|heif|mp4|mov|webm|3gp)$' then
    return false;
  end if;

  if not exists (
    select 1 from public.motos_oferecidas_envios
    where id = v_pasta::uuid
      and criado_em > now() - interval '2 hours'
  ) then
    return false;
  end if;

  -- 15 na tela; a folga e para quem tira um e poe outro.
  return (
    select count(*) from storage.objects
    where bucket_id = 'motos-oferecidas'
      and name like v_pasta || '/%'
  ) < 25;
end;
$$;

revoke all on function public.pode_anexar_moto(text) from public;
grant execute on function public.pode_anexar_moto(text) to anon, authenticated;

drop policy if exists "motos-oferecidas insert" on storage.objects;
create policy "motos-oferecidas insert" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'motos-oferecidas'
    and public.pode_anexar_moto(name)
  );

drop policy if exists "motos-oferecidas select" on storage.objects;
create policy "motos-oferecidas select" on storage.objects
  for select to authenticated
  using (bucket_id = 'motos-oferecidas');

drop policy if exists "motos-oferecidas delete" on storage.objects;
create policy "motos-oferecidas delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'motos-oferecidas');

-- ------------------------------------------------------------
-- 5. A FICHA PASSA A GUARDAR OS ANEXOS
--
--    E a mesma funcao da 0042, com "envio" e "anexos" a mais.
-- ------------------------------------------------------------

create or replace function public.oferecer_moto(p jsonb)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nome     text := left(btrim(coalesce(p->>'nome', '')), 80);
  v_telefone text := regexp_replace(coalesce(p->>'telefone', ''), '[^0-9]', '', 'g');
  v_marca    text := left(btrim(coalesce(p->>'marca', '')), 40);
  v_modelo   text := left(btrim(coalesce(p->>'modelo', '')), 60);
  v_existe   uuid;
  v_envio    uuid;
  v_anexos   text[] := '{}';
begin
  if length(v_telefone) < 10 or length(v_telefone) > 11 then
    raise exception 'telefone invalido';
  end if;

  if length(v_nome) < 2 then
    raise exception 'nome invalido';
  end if;

  if v_marca = '' or v_modelo = '' then
    raise exception 'moto invalida';
  end if;

  -- Robo ou abuso: o mesmo numero mandando ficha sem parar.
  if (
    select count(*) from public.motos_oferecidas
    where telefone = v_telefone
      and criado_em > now() - interval '24 hours'
  ) >= 5 then
    return true;
  end if;

  -- So vale envio aberto de verdade, e so arquivo da pasta dele.
  if (p->>'envio') ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    select id into v_envio
    from public.motos_oferecidas_envios
    where id = (p->>'envio')::uuid
      and criado_em > now() - interval '12 hours';
  end if;

  if v_envio is not null and jsonb_typeof(p->'anexos') = 'array' then
    select coalesce(array_agg(a.caminho order by a.ordem), '{}') into v_anexos
    from (
      select caminho, ordem
      from jsonb_array_elements_text(p->'anexos')
        with ordinality as x(caminho, ordem)
      where caminho ~ ('^' || v_envio::text || '/[0-9a-z-]{8,60}\.[0-9a-z]{3,4}$')
      order by ordem
      limit 15
    ) a;
  end if;

  -- Tocou duas vezes no botao: atualiza a mesma ficha.
  select id into v_existe
  from public.motos_oferecidas
  where telefone = v_telefone
    and lower(marca) = lower(v_marca)
    and lower(modelo) = lower(v_modelo)
    and criado_em > now() - interval '30 minutes'
    -- Se a loja ja comecou a mexer nela, nao apaga.
    and situacao = 'nova'
    and anotacao is null
  order by criado_em desc
  limit 1;

  if v_existe is not null then
    -- Reenviou sem anexo (recarregou a pagina): ficam os de antes.
    if v_envio is null then
      select envio_id, anexos into v_envio, v_anexos
      from public.motos_oferecidas where id = v_existe;
    end if;

    delete from public.motos_oferecidas where id = v_existe;
  end if;

  insert into public.motos_oferecidas (
    marca, modelo, versao, ano_fabricacao, ano_modelo, km, cor, placa,
    intencao, financiada, falta_quitar, doc_em_dia, unico_dono, manual,
    chave_reserva, sinistro, valor_esperado, observacoes,
    nome, telefone, cidade, envio_id, anexos
  )
  values (
    v_marca,
    v_modelo,
    nullif(left(btrim(coalesce(p->>'versao', '')), 60), ''),
    case when (p->>'ano_fabricacao') ~ '^[0-9]{4}$' then (p->>'ano_fabricacao')::int end,
    case when (p->>'ano_modelo') ~ '^[0-9]{4}$' then (p->>'ano_modelo')::int end,
    case when (p->>'km') ~ '^[0-9]{1,7}$' then (p->>'km')::int end,
    nullif(left(btrim(coalesce(p->>'cor', '')), 30), ''),
    nullif(left(upper(regexp_replace(coalesce(p->>'placa', ''), '[^A-Za-z0-9]', '', 'g')), 7), ''),
    case when p->>'intencao' in ('vender', 'trocar') then p->>'intencao' end,
    coalesce(p->>'financiada', '') = 'true',
    case when (p->>'falta_quitar') ~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' then (p->>'falta_quitar')::numeric end,
    case when p->>'doc_em_dia'    in ('sim', 'nao') then p->>'doc_em_dia' end,
    case when p->>'unico_dono'    in ('sim', 'nao') then p->>'unico_dono' end,
    case when p->>'manual'        in ('sim', 'nao') then p->>'manual' end,
    case when p->>'chave_reserva' in ('sim', 'nao') then p->>'chave_reserva' end,
    case when p->>'sinistro'      in ('sim', 'nao') then p->>'sinistro' end,
    case when (p->>'valor_esperado') ~ '^[0-9]{1,9}(\.[0-9]{1,2})?$' then (p->>'valor_esperado')::numeric end,
    nullif(left(btrim(coalesce(p->>'observacoes', '')), 600), ''),
    v_nome,
    v_telefone,
    nullif(left(btrim(coalesce(p->>'cidade', '')), 60), ''),
    v_envio,
    v_anexos
  );

  return true;
end;
$$;

-- Ninguem alem do site chama a funcao com outros poderes.
revoke all on function public.oferecer_moto(jsonb) from public;

grant execute
  on function public.oferecer_moto(jsonb)
  to anon, authenticated;

notify pgrst, 'reload schema';

-- Conferencia: fechado deve ser true, e limite_mb, 100.
select
  id                                  as balde,
  not public                          as fechado,
  round(file_size_limit / 1048576.0)  as limite_mb
from storage.buckets
where id = 'motos-oferecidas';
