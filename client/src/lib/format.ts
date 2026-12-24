const moneyFormat = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const wholeMoneyFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export const formatMoney = (value: string | number) => `Rs ${moneyFormat.format(Number(value))}`;
export const formatWholeMoney = (value: string | number) => `Rs ${wholeMoneyFormat.format(Number(value))}`;

/** 'HALF_DAY' -> 'Half day' */
export function formatEnum(value: string) {
  const words = value.replaceAll('_', ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => [...word][0] ?? '').join('').toUpperCase();
}

export function sumBy<T>(rows: T[], pick: (row: T) => string | number) {
  return rows.reduce((total, row) => total + Number(pick(row)), 0);
}
