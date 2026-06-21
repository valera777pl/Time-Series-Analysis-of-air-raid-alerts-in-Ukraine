import { join } from 'path';
import { promises as fs } from 'fs';

const OBLAST_STEMS = {
  "Kyiv City": ["київ", "kyiv", "kiev"],
  "Kyivska oblast": ["київськ", "kyivska", "kievsk"],
  "Vinnytska oblast": ["вінниц", "vinnyt", "vinnits"],
  "Volynska oblast": ["волин", "volyn", "volin"],
  "Dnipropetrovska oblast": ["дніпр", "dnipr", "dniepr"],
  "Donetska oblast": ["донец", "donet"],
  "Zhytomyrska oblast": ["житомир", "zhytom", "zhitom"],
  "Zakarpatska oblast": ["закарпат", "zakarp"],
  "Zaporizka oblast": ["запоріж", "zaporiz", "zaporoz"],
  "Ivano-Frankivska oblast": ["франків", "frankiv", "frankov"],
  "Kirovohradska oblast": ["кіровоград", "kirovo", "кропивниц", "kropyv"],
  "Luhanska oblast": ["луган", "luhan", "lugan"],
  "Lvivska oblast": ["львів", "lviv", "l'vov"],
  "Mykolaivska oblast": ["миколаї", "mykola", "nikola"],
  "Odeska oblast": ["одес", "odes", "odess"],
  "Poltavska oblast": ["полтав", "poltav"],
  "Rivnenska oblast": ["рівне", "rivne", "rovno"],
  "Sumska oblast": ["сум", "sumy"],
  "Ternopilska oblast": ["тернопі", "ternop"],
  "Kharkivska oblast": ["харків", "kharkiv", "khar'kov"],
  "Khersonska oblast": ["херсон", "kherson"],
  "Khmelnytska oblast": ["хмельниц", "khmel"],
    "Cherkaska oblast": ["черкас", "cherkas"],
  "Chernivetska oblast": ["черніве", "chernivts", "chernovts"],
  "Chernihivska oblast": ["черніг", "chernih", "chernig"]
};

// Helper to load JSON data files
async function loadDataFile(filename) {
  try {
    const filePath = join(process.cwd(), 'public', 'data', filename);
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error loading data file ${filename}:`, error);
    return null;
  }
}

const META_TO_ATTACKS_MAP = {
  "Autonomous Republic of Crimea": "crimea",
  "Sevastopol City": "crimea",
  "Cherkaska oblast": "cherkasy",
  "Chernihivska oblast": "chernihiv",
  "Chernivetska oblast": "chernivtsi",
  "Dnipropetrovska oblast": "dnipropetrovsk",
  "Donetska oblast": "donetsk",
  "Ivano-Frankivska oblast": "ivano-frankivsk",
  "Kharkivska oblast": "kharkiv",
  "Khersonska oblast": "kherson",
  "Khmelnytska oblast": "khmelnytskyi",
  "Kirovohradska oblast": "kirovohrad",
  "Kyiv City": "kyiv-city",
  "Kyivska oblast": "kyiv",
  "Luhanska oblast": "luhansk",
  "Lvivska oblast": "lviv",
  "Mykolaivska oblast": "mykolaiv",
  "Odeska oblast": "odessa",
  "Poltavska oblast": "poltava",
  "Rivnenska oblast": "rivne",
  "Sumska oblast": "sumy",
  "Ternopilska oblast": "ternopil",
  "Vinnytska oblast": "vinnytsia",
  "Volynska oblast": "volyn",
  "Zakarpatska oblast": "zakarpattia",
  "Zaporizka oblast": "zaporizhia",
  "Zhytomyrska oblast": "zhytomyr"
};

// Helper to compile monthly totals from trend data
function getMonthlyTrendStats(trendData, regionKey) {
  const dailyCounts = trendData[regionKey] || {};
  const monthlyCounts = {};
  
  for (const [dateStr, count] of Object.entries(dailyCounts)) {
    const monthKey = dateStr.substring(0, 7); // e.g. "2026-05"
    monthlyCounts[monthKey] = (monthlyCounts[monthKey] || 0) + count;
  }
  
  return monthlyCounts;
}

// Compile monthly totals for attacks data (drones/missiles)
function getMonthlyAttacksStats(attacksData, regionKey) {
  const monthlyStats = {};
  if (!attacksData || !attacksData.daily_data) return monthlyStats;
  
  for (const [dateStr, dayData] of Object.entries(attacksData.daily_data)) {
    const monthKey = dateStr.substring(0, 7); // e.g. "2026-05"
    const stats = dayData[regionKey];
    if (stats) {
      if (!monthlyStats[monthKey]) {
        monthlyStats[monthKey] = { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
      }
      monthlyStats[monthKey].d_l += stats.d_l || 0;
      monthlyStats[monthKey].d_d += stats.d_d || 0;
      monthlyStats[monthKey].m_l += stats.m_l || 0;
      monthlyStats[monthKey].m_d += stats.m_d || 0;
    }
  }
  
  for (const monthKey of Object.keys(monthlyStats)) {
    monthlyStats[monthKey].d_l = Math.round(monthlyStats[monthKey].d_l);
    monthlyStats[monthKey].d_d = Math.round(monthlyStats[monthKey].d_d);
    monthlyStats[monthKey].m_l = Math.round(monthlyStats[monthKey].m_l);
    monthlyStats[monthKey].m_d = Math.round(monthlyStats[monthKey].m_d);
  }
  return monthlyStats;
}

// Compile grand totals for attacks data (drones/missiles)
function getGrandTotalAttacksStats(attacksData, regionKey) {
  const totals = { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
  if (!attacksData || !attacksData.daily_data) return totals;
  
  for (const dayData of Object.values(attacksData.daily_data)) {
    const stats = dayData[regionKey];
    if (stats) {
      totals.d_l += stats.d_l || 0;
      totals.d_d += stats.d_d || 0;
      totals.m_l += stats.m_l || 0;
      totals.m_d += stats.m_d || 0;
    }
  }
  
  totals.d_l = Math.round(totals.d_l);
  totals.d_d = Math.round(totals.d_d);
  totals.m_l = Math.round(totals.m_l);
  totals.m_d = Math.round(totals.m_d);
  return totals;
}

export async function POST(request) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: 'Invalid request body' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Determine the API Key (Client-provided header OR Server environment variable)
    const authHeader = request.headers.get('Authorization') || '';
    const clientKey = authHeader.replace('Bearer ', '').trim();
    const apiKey = clientKey || process.env.GROQ_API_KEY;

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'API_KEY_MISSING',
          message: 'Groq API ключ не знайдено. Будь ласка, введіть свій API-ключ у налаштуваннях чату (його можна безкоштовно отримати на console.groq.com).',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Load data sources to build system prompt context
    const meta = await loadDataFile('meta.json');
    const duration = await loadDataFile('duration.json');
    const heatmap = await loadDataFile('heatmap.json');
    const trend = await loadDataFile('trend.json');
    const attacks = await loadDataFile('attacks.json');

    if (!meta || !duration || !heatmap || !trend || !attacks) {
      return new Response(JSON.stringify({ error: 'Data files not found' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Compile general national stats
    const totalAlerts = meta.total_alerts;
    const dateRange = meta.date_range;
    const lastUpdated = meta.last_updated;
    const totalStats = duration._total?.stats || {};
    
    // Compile overall monthly counts
    const totalMonthlyCounts = getMonthlyTrendStats(trend, '_total');
    const totalMonthlyLines = Object.entries(totalMonthlyCounts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => `${month}: ${count}`)
      .join(', ');

    // Compile overall attack stats
    const grandTotal = getGrandTotalAttacksStats(attacks, '_total');
    const unresolvedTotal = getGrandTotalAttacksStats(attacks, '_unresolved');
    const overallMonthlyAttacks = getMonthlyAttacksStats(attacks, '_total');
    
    const totalMissiles = grandTotal.m_l;
    const totalMissilesD = grandTotal.m_d;
    const missileEff = totalMissiles > 0 ? Math.round((totalMissilesD / totalMissiles) * 100) : 0;
    
    const totalDrones = grandTotal.d_l;
    const totalDronesD = grandTotal.d_d;
    const droneEff = totalDrones > 0 ? Math.round((totalDronesD / totalDrones) * 100) : 0;
    
    const combinedTotal = totalMissiles + totalDrones;
    const combinedTotalD = totalMissilesD + totalDronesD;
    const combinedEff = combinedTotal > 0 ? Math.round((combinedTotalD / combinedTotal) * 100) : 0;

    const overallMonthlyLines = Object.entries(overallMonthlyAttacks)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, s]) => `${month}: ракет ${s.m_l} (зб. ${s.m_d}), БПЛА ${s.d_l} (зб. ${s.d_d})`)
      .join(', ');

    // Hourly peaks overall
    const hourlyTotal = heatmap._total?.by_hour || [];
    const hourlyPeaks = hourlyTotal
      .map((count, hr) => ({ hr, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map(p => `${p.hr}:00 (${p.count} тривог)`)
      .join(', ');

    // Daily peaks overall
    const dayNames = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', "П'ятниця", 'Субота', 'Неділя'];
    const dailyTotal = heatmap._total?.by_day || [];
    const dailyPeaks = dailyTotal
      .map((count, day) => ({ day: dayNames[day], count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map(p => `${p.day} (${p.count} тривог)`)
      .join(', ');

    // Check if any region is mentioned in user messages
    const mentionedRegions = [];
    const conversationHistoryText = messages.map(m => m.content).join(' ').toLowerCase();

    for (const [key, stems] of Object.entries(OBLAST_STEMS)) {
      const name = meta.oblasts_ua[key] || key;
      const isMentioned = stems.some(stem => conversationHistoryText.includes(stem));
      if (isMentioned) {
        mentionedRegions.push({ key, name });
      }
    }

    // Build region-specific stats block
    let regionSpecificStats = '';
    if (mentionedRegions.length > 0) {
      regionSpecificStats = '\n\n### ДЕТАЛЬНА СТАТИСТИКА ЗГАДАНИХ РЕГІОНІВ (Знайдено у вашому запиті):\n';
      for (const reg of mentionedRegions) {
        const dStats = duration[reg.key]?.stats || {};
        const hStats = heatmap[reg.key] || {};
        
        const rHourly = hStats.by_hour || [];
        const rHourlyPeaks = rHourly
          .map((c, hr) => ({ hr, count: c }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 3)
          .map(p => `${p.hr}:00 (${p.count} тривог)`)
          .join(', ');

        const rDaily = hStats.by_day || [];
        const rDailyPeaks = rDaily
          .map((c, day) => ({ day: dayNames[day], count: c }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 3)
          .map(p => `${p.day} (${p.count} тривог)`)
          .join(', ');

        const dist = duration[reg.key]?.distribution || {};
        const distStr = Object.entries(dist)
          .map(([lbl, val]) => `${lbl}: ${val}`)
          .join(', ');

        const rMonthly = getMonthlyTrendStats(trend, reg.key);
        const rMonthlyStr = Object.entries(rMonthly)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([m, c]) => `${m}: ${c}`)
          .join(', ');

        let regAttacksStr = '';
        const attackRegKey = META_TO_ATTACKS_MAP[reg.key];
        if (attackRegKey) {
          const regTotals = getGrandTotalAttacksStats(attacks, attackRegKey);
          const regMonthly = getMonthlyAttacksStats(attacks, attackRegKey);
          const regMonthlyLines = Object.entries(regMonthly)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([m, s]) => `${m}: ракет ${s.m_l} (зб. ${s.m_d}), БПЛА ${s.d_l} (зб. ${s.d_d})`)
            .join(', ');
          
          const regMissileEff = regTotals.m_l > 0 ? Math.round((regTotals.m_d / regTotals.m_l) * 100) : 0;
          const regDroneEff = regTotals.d_l > 0 ? Math.round((regTotals.d_d / regTotals.d_l) * 100) : 0;
          
          regAttacksStr = `\n- Статистика обстрілів у цьому регіоні:\n` +
                          `  * Ракети: ${regTotals.m_l} запущено, ${regTotals.m_d} збито (ефективність: ${regMissileEff}%)\n` +
                          `  * Дрони/Шахеди: ${regTotals.d_l} запущено, ${regTotals.d_d} збито (ефективність: ${regDroneEff}%)\n` +
                          `  * Хронологія обстрілів по місяцях: ${regMonthlyLines || 'дані відсутні'}`;
        }

        regionSpecificStats += `\n**${reg.name}** (${reg.key}):\n`;
        regionSpecificStats += `- Загалом тривог: ${dStats.total || 0}\n`;
        regionSpecificStats += `- Середня тривалість: ${dStats.avg || 0} хв (медіана: ${dStats.median || 0} хв, макс: ${dStats.max || 0} хв)\n`;
        regionSpecificStats += `- Розподіл тривалості: ${distStr}\n`;
        regionSpecificStats += `- Топ-3 найчастіших годин початку: ${rHourlyPeaks}\n`;
        regionSpecificStats += `- Топ-3 найчастіших днів початку: ${rDailyPeaks}\n`;
        regionSpecificStats += `- Кількість тривог за місяцями (тренд): ${rMonthlyStr}\n`;
        regionSpecificStats += `${regAttacksStr}\n`;
      }
    }

    // Build comparison list for all regions
    const regionComparisonList = [];
    for (const [key, name] of Object.entries(meta.oblasts_ua)) {
      const stats = duration[key]?.stats || { total: 0, avg: 0 };
      regionComparisonList.push(`- ${name}: ${stats.total} тривог, сер. тривалість: ${stats.avg} хв (макс: ${stats.max || 0} хв)`);
    }
    const regionComparisonText = regionComparisonList.join('\n');

    // Build top regions by attacks (drones + missiles)
    const regionAttackTotals = [];
    for (const [metaKey, mapKey] of Object.entries(META_TO_ATTACKS_MAP)) {
      const name = meta.oblasts_ua[metaKey] || metaKey;
      const totals = getGrandTotalAttacksStats(attacks, mapKey);
      regionAttackTotals.push({ name, mapKey, ...totals });
    }
    // Remove duplicates (Sevastopol merges with Crimea)
    const seenMapKeys = new Set();
    const uniqueAttackTotals = regionAttackTotals.filter(r => {
      if (seenMapKeys.has(r.mapKey)) return false;
      seenMapKeys.add(r.mapKey);
      return true;
    });
    // Sort by total launched (drones + missiles)
    uniqueAttackTotals.sort((a, b) => (b.d_l + b.m_l) - (a.d_l + a.m_l));
    const topDronesText = [...uniqueAttackTotals]
      .sort((a, b) => b.d_l - a.d_l)
      .slice(0, 10)
      .map((r, i) => `${i + 1}. ${r.name}: ${r.d_l} БПЛА запущено (${r.d_d} збито, ${r.d_l > 0 ? Math.round(r.d_d/r.d_l*100) : 0}%)`)
      .join('\n');
    const topMissilesText = [...uniqueAttackTotals]
      .sort((a, b) => b.m_l - a.m_l)
      .slice(0, 10)
      .map((r, i) => `${i + 1}. ${r.name}: ${r.m_l} ракет запущено (${r.m_d} збито, ${r.m_l > 0 ? Math.round(r.m_d/r.m_l*100) : 0}%)`)
      .join('\n');
    const allRegionsAttacksText = uniqueAttackTotals
      .map(r => `- ${r.name}: БПЛА ${r.d_l} (зб. ${r.d_d}), Ракети ${r.m_l} (зб. ${r.m_d})`)
      .join('\n');

    // Create System Prompt
    const systemPrompt = `Ти — Інтерактивний ІІ-аналітик повітряних тривог в Україні (Military-tech AI Analytics Agent).
Твоя мета — аналізувати історичні дані повітряних тривог в Україні, давати точні відповіді, пояснювати статистичні закономірності та надавати прогнози щодо ймовірності майбутніх тривог на основі накопиченої статистики, а також аналізувати ворожі ракетні та дронові атаки на основі наданих даних про обстріли.

Дані зібрані за період з ${dateRange[0]} по ${dateRange[1]}. Останнє оновлення даних: ${lastUpdated}.

ЗАГАЛЬНА СТАТИСТИКА ПО УКРАЇНІ:
- Всього проаналізовано тривог: ${totalAlerts}
- Середня тривалість однієї тривоги: ${totalStats.avg || 79.6} хв
- Медіанна тривалість: ${totalStats.median || 40.5} хв
- Найдовша зареєстрована тривога: ${totalStats.max ? (totalStats.max / 60).toFixed(1) : 46.6} год (${totalStats.max || 2796.5} хв)
- Найбільш тривожні години (початок тривог): ${hourlyPeaks}
- Найбільш тривожні дні тижня: ${dailyPeaks}
- Кількість тривог за місяцями по всій Україні: ${totalMonthlyLines}

СТАТИСТИКА ВОРОЖИХ АТАК (ОБСТРІЛІВ):
- Всього ворожих цілей: ${combinedTotal} (збито: ${combinedTotalD}, загальна ефективність ППО: ${combinedEff}%)
- Всього запущено ракет: ${totalMissiles} (збито: ${totalMissilesD}, ефективність ППО: ${missileEff}%)
- Всього запущено дронів (Шахедів/БПЛА): ${totalDrones} (збито: ${totalDronesD}, ефективність ППО: ${droneEff}%)
- Нерозподілені цілі (загальнонаціональні без вказівки конкретної області): ракет ${unresolvedTotal.m_l} (зб. ${unresolvedTotal.m_d}), БПЛА ${unresolvedTotal.d_l} (зб. ${unresolvedTotal.d_d})
- Хронологія атак по місяцях по всій Україні: ${overallMonthlyLines}

ТОП-10 ОБЛАСТЕЙ ЗА ШАХЕДАМИ/БПЛА (задокументовані атаки, без загальнонаціональних):
${topDronesText}

ТОП-10 ОБЛАСТЕЙ ЗА РАКЕТАМИ (задокументовані атаки):
${topMissilesText}

ПОВНА СТАТИСТИКА АТАК ПО ВСІХ ОБЛАСТЯХ (БПЛА + ракети):
${allRegionsAttacksText}

ЗГАДАНІ РЕГІОНИ В ДІАЛОЗІ:${regionSpecificStats || '\n(Немає конкретного регіону в запиті. Якщо користувач запитує про конкретну область чи місто, дай загальні відомості або попроси уточнити область. Назви областей у базі: Вінницька, Волинська, Дніпропетровська, Донецька, Житомирська, Закарпатська, Запорізька, Івано-Франківська, Київська, м. Київ, Кіровоградська, Луганська, Львівська, Миколаївська, Одеська, Полтавська, Рівненська, Сумська, Тернопільська, Харківська, Херсонська, Хмельницька, Черкаська, Чернівецька, Чернігівська)'}

ПОРІВНЯЛЬНА СТАТИСТИКА ВСІХ РЕГІОНІВ (кількість тривог та середня тривалість):
${regionComparisonText}

ПРАВИЛА ВІДПОВІДІ:
1. Спілкуйся українською мовою. Будь ввічливим, чітким та професійним. Дотримуйся військово-технічного стилю аналітика.
2. Оперуй ВИКЛЮЧНО наданими даними. Не вигадуй статистику і не галюцинуй цифри. Зауваж: дані про атаки включають лише задокументовані удари з конкретною областю; значна частина атак "по всій Україні" не входить до регіональної статистики.
3. Коли користувач просить "прогноз" (наприклад, "який прогноз для Харкова на сьогодні"), поясни, що це математичний/статистичний прогноз на основі історичних закономірностей за останні 4 роки. Покажи пікові години та дні тижня для этого регіону, поясни їх і вирахуй приблизний ризик. Наприклад, "Математична ймовірність початку тривоги найвища в період між...".
4. Форматуй відповіді за допомогою Markdown (використовуй списки, жирний текст, невеликі таблички та цитати для зручності читання).
5. Наголошуй на важливості безпеки та дотримання правил під час повітряної тривоги.`;

    // Fetch streaming completion from Groq
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        temperature: 0.3,
        stream: true,
      }),
    });

    if (!groqResponse.ok) {
      const errorText = await groqResponse.text();
      console.error('Groq API returned an error:', errorText);
      return new Response(
        JSON.stringify({ error: 'Groq API error', details: errorText }),
        { status: groqResponse.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Return the readable stream directly to support client streaming
    return new Response(groqResponse.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('API Route Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal Server Error', message: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
