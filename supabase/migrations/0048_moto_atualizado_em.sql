-- BLACKOUT MOTOS
-- Data da última alteração de cada moto, para o mapa do site
-- (pedido de 01/12/2026).
--
-- OPCIONAL. O site funciona sem isto: enquanto não rodar, o
-- mapa do site usa a data de entrada da moto. Rodando, o Google
-- passa a saber também quando o PREÇO ou a ficha mudou - e
-- revisita a página da moto mais rápido.
--
-- Execute UMA VEZ no SQL Editor do Supabase. Pode rodar de novo
-- sem problema.

alter table public.motorcycles
  add column if not exists atualizado_em timestamptz not null default now();

create or replace function public.motorcycles_marca_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists motorcycles_atualizado_em on public.motorcycles;

create trigger motorcycles_atualizado_em
  before update on public.motorcycles
  for each row
  execute function public.motorcycles_marca_atualizado_em();

-- A mesma função do site (0028), agora com atualizado_em no fim.
drop function if exists public.estoque_publico();

create function public.estoque_publico()
returns table (
  id                   uuid,
  marca                text,
  modelo               text,
  versao               text,
  cor                  text,
  ano_fabricacao       text,
  ano_modelo           text,
  quilometragem        numeric,
  cilindrada           text,
  preco_anunciado      numeric,
  possui_manual        boolean,
  possui_chave_reserva boolean,
  unico_dono           boolean,
  data_entrada         date,
  na_capa              boolean,
  atualizado_em        timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select
    m.id::uuid,
    m.marca::text,
    m.modelo::text,
    m.versao::text,
    m.cor::text,
    m.ano_fabricacao::text,
    m.ano_modelo::text,
    m.quilometragem::numeric,
    m.cilindrada::text,
    m.preco_anunciado::numeric,
    m.possui_manual::boolean,
    m.possui_chave_reserva::boolean,
    m.unico_dono::boolean,
    m.data_entrada::date,
    coalesce(m.na_capa, false)::boolean,
    m.atualizado_em
  from public.motorcycles m
  where m.status = 'disponivel'
  order by m.data_entrada desc nulls last;
$$;

grant execute
  on function public.estoque_publico()
  to anon, authenticated;

notify pgrst, 'reload schema';
