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

    if (!meta || !duration || !heatmap || !trend) {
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

        regionSpecificStats += `\n**${reg.name}** (${reg.key}):\n`;
        regionSpecificStats += `- Загалом тривог: ${dStats.total || 0}\n`;
        regionSpecificStats += `- Середня тривалість: ${dStats.avg || 0} хв (медіана: ${dStats.median || 0} хв, макс: ${dStats.max || 0} хв)\n`;
        regionSpecificStats += `- Розподіл тривалості: ${distStr}\n`;
        regionSpecificStats += `- Топ-3 найчастіших годин початку: ${rHourlyPeaks}\n`;
        regionSpecificStats += `- Топ-3 найчастіших днів початку: ${rDailyPeaks}\n`;
        regionSpecificStats += `- Кількість тривог за місяцями (тренд): ${rMonthlyStr}\n`;
      }
    }

    // Build comparison list for all regions
    const regionComparisonList = [];
    for (const [key, name] of Object.entries(meta.oblasts_ua)) {
      const stats = duration[key]?.stats || { total: 0, avg: 0 };
      regionComparisonList.push(`- ${name}: ${stats.total} тривог, сер. тривалість: ${stats.avg} хв (макс: ${stats.max || 0} хв)`);
    }
    const regionComparisonText = regionComparisonList.join('\n');

    // Create System Prompt
    const systemPrompt = `Ти — Інтерактивний ІІ-аналітик повітряних тривог в Україні (Military-tech AI Analytics Agent).
Твоя мета — аналізувати історичні дані повітряних тривог в Україні, давати точні відповіді, пояснювати статистичні закономірності та надавати прогнози щодо ймовірності майбутніх тривог на основі накопиченої статистики.

Дані зібрані за період з ${dateRange[0]} по ${dateRange[1]}. Останнє оновлення даних: ${lastUpdated}.

ЗАГАЛЬНА СТАТИСТИКА ПО УКРАЇНІ:
- Всього проаналізовано тривог: ${totalAlerts}
- Середня тривалість однієї тривоги: ${totalStats.avg || 79.6} хв
- Медіанна тривалість: ${totalStats.median || 40.5} хв
- Найдовша зареєстрована тривога: ${totalStats.max ? (totalStats.max / 60).toFixed(1) : 46.6} год (${totalStats.max || 2796.5} хв)
- Найбільш тривожні години (початок тривог): ${hourlyPeaks}
- Найбільш тривожні дні тижня: ${dailyPeaks}
- Кількість тривог за місяцями по всій Україні: ${totalMonthlyLines}

ЗГАДАНІ РЕГІОНИ В ДІАЛОЗІ:${regionSpecificStats || '\n(Немає конкретного регіону в запиті. Якщо користувач запитує про конкретну область чи місто, дай загальні відомості або попроси уточнити область. Назви областей у базі: Вінницька, Волинська, Дніпропетровська, Донецька, Житомирська, Закарпатська, Запорізька, Івано-Франківська, Київська, м. Київ, Кіровоградська, Луганська, Львівська, Myколаївська, Одеська, Полтавська, Рівненська, Сумська, Тернопільська, Харківська, Херсонська, Хмельницька, Черкаська, Чернівецька, Чернігівська)'}

ПОРІВНЯЛЬНА СТАТИСТИКА ВСІХ РЕГІОНІВ (кількість тривог та середня тривалість):
${regionComparisonText}

ПРАВИЛА ВІДПОВІДІ:
1. Спілкуйся українською мовою. Будь ввічливим, чітким та професійним. Дотримуйся військово-технічного стилю аналітика.
2. Оперуй ВИКЛЮЧНО наданими даними. Не вигадуй статистику і не галюцинуй цифри.
3. Коли користувач просить "прогноз" (наприклад, "який прогноз для Харкова на сьогодні"), поясни, що це математичний/статистичний прогноз на основі історичних закономірностей за останні 4 роки. Покажи пікові години та дні тижня для цього регіону, поясни їх і вирахуй приблизний ризик. Наприклад, "Математична ймовірність початку тривоги найвища в період між...".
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
