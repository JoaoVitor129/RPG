export function putById<T extends { id: string }>(
  list: T[],
  data: T,
  existing: boolean,
): T[] {
  if (!existing) return [...list, data];
  if (!list.some((item) => item.id === data.id))
    throw new Error("O registro já foi removido.");
  return list.map((item) => (item.id === data.id ? data : item));
}
