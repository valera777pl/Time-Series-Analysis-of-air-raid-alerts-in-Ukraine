let cachedData = null;
let cacheTime = 0;

export async function GET() {
  const now = Date.now();
  // Return cached data if it's less than 15 seconds old
  if (cachedData && (now - cacheTime < 15000)) {
    return new Response(JSON.stringify(cachedData), {
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=15'
      },
    });
  }

  try {
    const res = await fetch('https://ubilling.net.ua/aerialalerts/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AlertAnalyticsDashboard/1.0',
      },
    });
    
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    
    const data = await res.json();
    cachedData = data;
    cacheTime = now;
    
    return new Response(JSON.stringify(data), {
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=15'
      },
    });
  } catch (error) {
    console.error('Error fetching live alerts:', error);
    
    // Return stale cache if available
    if (cachedData) {
      return new Response(JSON.stringify(cachedData), {
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    return new Response(JSON.stringify({ error: 'Failed to fetch live alerts', states: {} }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
