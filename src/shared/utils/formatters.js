export const formatMoney = (amount) => {
  const numeric = Number(amount) || 0;
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(numeric));

  return `ARS ${formatted}`;
};

export const toISODate = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getTodayISODate = () => toISODate(new Date());

const LEGACY_MONTHS = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  sep: 8,
  sept: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

/**
 * Parsea una fecha guardada: ISO (YYYY-MM-DD) o el formato heredado
 * en español (ej: "03 nov 2026"). Devuelve null si no la reconoce.
 */
export const parseTransactionDate = (value) => {
  if (!value) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  const legacyMatch = /^(\d{1,2})\s+([a-záéíóú]+)\s+(\d{4})$/i.exec(value.trim());
  if (legacyMatch) {
    const month = LEGACY_MONTHS[legacyMatch[2].toLowerCase()];
    if (month !== undefined) {
      return new Date(Number(legacyMatch[3]), month, Number(legacyMatch[1]));
    }
  }

  return null;
};

export const isInReferenceMonth = (value, reference = new Date()) => {
  const parsed = parseTransactionDate(value);
  return (
    parsed !== null &&
    parsed.getFullYear() === reference.getFullYear() &&
    parsed.getMonth() === reference.getMonth()
  );
};

export const formatDisplayDate = (isoOrTextDate) => {
  if (!isoOrTextDate) return '';
  const dateObj = parseTransactionDate(isoOrTextDate);
  if (!dateObj) return isoOrTextDate;
  return dateObj.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getCurrentMonthYear = () => {
  const now = new Date();
  const month = now.toLocaleDateString('es-ES', { month: 'long' });
  const capitalized = month.charAt(0).toUpperCase() + month.slice(1);
  return `${capitalized} ${now.getFullYear()}`;
};

const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export const exportTransactionsToCSV = (transactions) => {
  if (!transactions.length) return;

  const header = ['ID', 'Tipo', 'Descripcion', 'Monto', 'Categoria', 'Fecha'];
  const rows = transactions.map((t) =>
    [
      t.id,
      escapeCsv(t.type),
      escapeCsv(t.description),
      t.amount,
      escapeCsv(t.category),
      escapeCsv(t.date),
    ].join(',')
  );
  const csv = [header.join(','), ...rows].join('\n') + '\n';

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `finanzas_reporte_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
