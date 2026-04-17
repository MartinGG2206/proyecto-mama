export function buildPaginationMeta(
  query: { page?: number; pageSize?: number } = {},
  total: number,
) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.max(1, Math.min(100, Number(query.pageSize) || 10));

  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function normalizeWhatsapp(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

export function buildWhatsAppLink(phone: string, message?: string): string {
  const normalized = normalizeWhatsapp(phone).replace('+', '');
  const text = encodeURIComponent(message ?? '');
  return `https://wa.me/${normalized}${text ? `?text=${text}` : ''}`;
}

export function currency(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value);
}
