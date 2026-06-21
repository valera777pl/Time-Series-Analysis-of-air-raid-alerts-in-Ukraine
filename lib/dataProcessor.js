/**
 * Data loading and processing utilities.
 * Loads pre-aggregated JSON files and provides filtering/aggregation.
 */

let metaCache = null;
let trendCache = null;
let heatmapCache = null;
let durationCache = null;
let attacksCache = null;

export async function loadMeta() {
  if (metaCache) return metaCache;
  const res = await fetch('/data/meta.json');
  metaCache = await res.json();
  return metaCache;
}

export async function loadAttacksData() {
  if (attacksCache) return attacksCache;
  const res = await fetch('/data/attacks.json');
  attacksCache = await res.json();
  return attacksCache;
}

export async function loadTrendData() {
  if (trendCache) return trendCache;
  const res = await fetch('/data/trend.json');
  trendCache = await res.json();
  return trendCache;
}

export async function loadHeatmapData() {
  if (heatmapCache) return heatmapCache;
  const res = await fetch('/data/heatmap.json');
  heatmapCache = await res.json();
  return heatmapCache;
}

export async function loadDurationData() {
  if (durationCache) return durationCache;
  const res = await fetch('/data/duration.json');
  durationCache = await res.json();
  return durationCache;
}

/**
 * Get trend data for specified regions within a date range,
 * grouped by day/week/month.
 */
export function getTrendSeries(trendData, regions, startDate, endDate, grouping = 'day') {
  const series = {};

  for (const region of regions) {
    const regionKey = region === '_total' ? '_total' : region;
    const dailyCounts = trendData[regionKey] || {};

    // Filter by date range
    const filteredEntries = Object.entries(dailyCounts).filter(
      ([date]) => date >= startDate && date <= endDate
    );

    if (grouping === 'day') {
      series[region] = filteredEntries.map(([date, count]) => ({ date, count }));
    } else if (grouping === 'week') {
      const weekMap = {};
      for (const [date, count] of filteredEntries) {
        const d = new Date(date);
        // Get Monday of this week
        const dayOfWeek = d.getDay();
        const diff = d.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        const monday = new Date(d);
        monday.setDate(diff);
        const weekKey = monday.toISOString().split('T')[0];
        weekMap[weekKey] = (weekMap[weekKey] || 0) + count;
      }
      series[region] = Object.entries(weekMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));
    } else if (grouping === 'month') {
      const monthMap = {};
      for (const [date, count] of filteredEntries) {
        const monthKey = date.substring(0, 7);
        monthMap[monthKey] = (monthMap[monthKey] || 0) + count;
      }
      series[region] = Object.entries(monthMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));
    }
  }

  return series;
}

/**
 * Merge multiple region series into a unified dataset for Recharts.
 * Returns: [{ date, region1: count, region2: count, ... }, ...]
 */
export function mergeSeriesToChartData(series, meta) {
  const allDates = new Set();
  for (const region of Object.keys(series)) {
    for (const point of series[region]) {
      allDates.add(point.date);
    }
  }

  const dateMap = {};
  for (const date of allDates) {
    dateMap[date] = { date };
  }

  for (const [region, points] of Object.entries(series)) {
    const label = region === '_total' ? 'Вся Україна' : (meta?.oblasts_ua?.[region] || region);
    for (const point of points) {
      dateMap[point.date][label] = point.count;
    }
  }

  return Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Calculate date range from preset.
 */
export function getDateRange(preset, metaDateRange) {
  const endDate = metaDateRange[1];
  if (!preset || preset === 'all') {
    return [metaDateRange[0], endDate];
  }

  const end = new Date(endDate);
  const daysMap = { '1m': 30, '3m': 90, '6m': 180, '1y': 365, '2y': 730 };
  const days = daysMap[preset] || 365;
  const start = new Date(end);
  start.setDate(start.getDate() - days);

  return [start.toISOString().split('T')[0], endDate];
}
