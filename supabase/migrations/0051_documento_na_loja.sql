-- Em nome de quem está o documento da moto (pedido de 22/12/2026).
--
-- A loja compra a moto e o documento continua no nome do antigo
-- dono até a transferência. Este campo marca se já passou para o
-- nome da loja:
--   true  = no nome da loja
--   false = ainda no nome do antigo proprietário
--   null  = ninguém marcou ainda
--
-- Pode rodar mais de uma vez sem quebrar nada.

alter table public.motorcycles
  add column if not exists documento_na_loja boolean;

comment on column public.motorcycles.documento_na_loja is
  'true = documento no nome da loja; false = ainda no nome do antigo proprietário; null = não informado';
