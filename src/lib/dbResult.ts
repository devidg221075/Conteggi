/** Lancia se la risposta di Supabase contiene un errore: niente fallimenti silenziosi. */
export function must<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(res.error.message);
  return res;
}
