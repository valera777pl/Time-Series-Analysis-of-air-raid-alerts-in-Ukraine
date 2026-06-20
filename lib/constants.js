// Chart color palette for multi-region comparison
export const CHART_COLORS = [
  '#3b82f6', // blue
  '#facc15', // yellow
  '#22c55e', // green
  '#f472b6', // pink
  '#a78bfa', // purple
  '#fb923c', // orange
  '#2dd4bf', // teal
  '#f87171', // red
  '#818cf8', // indigo
  '#34d399', // emerald
  '#fbbf24', // amber
  '#c084fc', // violet
];

// Period presets for date range picker
export const PERIOD_PRESETS = [
  { label: 'Останній місяць', value: '1m', days: 30 },
  { label: '3 місяці', value: '3m', days: 90 },
  { label: '6 місяців', value: '6m', days: 180 },
  { label: '1 рік', value: '1y', days: 365 },
  { label: 'Свій період', value: 'custom', days: null },
  { label: 'Увесь період', value: 'all', days: null },
];

// Grouping modes for trend chart
export const GROUPING_MODES = [
  { label: 'Дні', value: 'day' },
  { label: 'Тижні', value: 'week' },
  { label: 'Місяці', value: 'month' },
];

// Day names (Monday first)
export const DAY_NAMES_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
export const DAY_NAMES_FULL = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', "П'ятниця", 'Субота', 'Неділя'];

// Hour labels
export const HOUR_LABELS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);

// Format large numbers
export function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return String(num);
}

// Format duration in minutes to human-readable
export function formatDuration(minutes) {
  if (minutes < 60) return `${Math.round(minutes)} хв`;
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (mins === 0) return `${hours} год`;
  return `${hours} год ${mins} хв`;
}

// Format date to locale string
export function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Get short month name
export function formatMonth(monthStr) {
  const [year, month] = monthStr.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('uk-UA', { month: 'short', year: '2-digit' });
}
