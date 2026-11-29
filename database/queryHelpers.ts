export function buildFilter<T extends Record<string, unknown>>(filters: Partial<T>) {
  const result: Partial<T> = {};

  for (const [key, value] of Object.entries(filters) as Array<[keyof T, T[keyof T]]>) {
    if (value !== undefined && value !== null) {
      result[key] = value;
    }
  }

  return result;
}

export function formatIsoDate(date: Date) {
  return date.toISOString();
}
