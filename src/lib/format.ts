export function formatEgp(amount: number): string {
  return `${new Intl.NumberFormat('ar-EG').format(amount)} ج.م`;
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
