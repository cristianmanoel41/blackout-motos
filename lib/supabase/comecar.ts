/*
 * Dispara uma consulta ao banco agora, sem esperar a resposta.
 *
 * A consulta do Supabase so sai quando alguem espera por ela
 * (await). Numa tela com dez consultas escritas uma embaixo da
 * outra, cada uma so comecava depois de a anterior voltar, e a
 * tela demorava a soma de todas.
 *
 * Com isto, as consultas que nao dependem umas das outras saem
 * juntas no comeco, e cada parte da tela espera so a sua - que
 * em geral ja chegou. A tela passa a demorar o tempo da mais
 * lenta, e nao a soma.
 *
 * O catch vazio so existe para o Node nao reclamar de erro "sem
 * dono" enquanto ninguem esperou a resposta ainda. Quem fizer
 * await continua recebendo o erro normalmente.
 */
export function comecar<T>(consulta: PromiseLike<T>): Promise<T> {
  const pedido = Promise.resolve(consulta)
  pedido.catch(() => {})
  return pedido
}
