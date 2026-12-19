-- ============================================================
-- BLACKOUT MOTOS - Arquivar motos oferecidas
-- ============================================================
--
-- A moto que nao interessa no momento sai da lista principal
-- sem ser apagada. Fica em "Arquivadas" e pode voltar a
-- qualquer hora, com a situacao, a proposta e a anotacao que
-- ja tinha.
--
-- Vazio = na lista. Com data = arquivada naquele dia.
--
-- Nao depende da 0049 (fotos e videos): pode rodar antes ou
-- depois dela.
--
-- Rode este arquivo inteiro no SQL Editor do Supabase.
-- Pode rodar mais de uma vez sem quebrar nada.
-- ============================================================

alter table public.motos_oferecidas
  add column if not exists arquivada_em timestamptz;

notify pgrst, 'reload schema';

-- Conferencia: deve mostrar o total de fichas e 0 arquivadas.
select
  count(*)            as fichas,
  count(arquivada_em) as arquivadas
from public.motos_oferecidas;
