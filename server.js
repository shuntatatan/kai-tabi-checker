const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3456;

const HOTELS = [
  { name: '界 ポロト',   hotelId: '0000000129', planId: '0000000063' },
  { name: '界 津軽',     hotelId: '0000000114', planId: '0000000431' },
  { name: '界 秋保',     hotelId: '0000000133', planId: '0000000016' },
  { name: '界 鬼怒川',   hotelId: '0000000121', planId: '0000000173' },
  { name: '界 箱根',     hotelId: '0000000117', planId: '0000000338' },
  { name: '界 仙石原',   hotelId: '0000000124', planId: '0000000116' },
  { name: '界 アンジン', hotelId: '0000000122', planId: '0000000092' },
  { name: '界 伊東',     hotelId: '0000000108', planId: '0000000523' },
  { name: '界 遠州',     hotelId: '0000000113', planId: '0000000566' },
  { name: '界 アルプス', hotelId: '0000000123', planId: '0000000079' },
  { name: '界 奥飛騨',   hotelId: '0000000134', planId: '0000000022' },
  { name: '界 加賀',     hotelId: '0000000103', planId: '0000000506' },
  { name: '界 玉造',     hotelId: '0000000106', planId: '0000000512' },
  { name: '界 出雲',     hotelId: '0000000132', planId: '0000000028' },
  { name: '界 長門',     hotelId: '0000000126', planId: '0000000040' },
  { name: '界 雲仙',     hotelId: '0000000131', planId: '0000000083' },
  { name: '界 別府',     hotelId: '0000000128', planId: '0000000088' },
  { name: '界 由布院',   hotelId: '0000000130', planId: '0000000066' },
  { name: '界 阿蘇',     hotelId: '0000000115', planId: '0000000428' },
  { name: '界 霧島',     hotelId: '0000000127', planId: '0000000086' },
];

function fetchVacancy(hotelId, planId, monthlyDate) {
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams({
      hotelId, planId, monthlyDate,
      adult: '2', stayLength: '1',
      underTwelve: '0', underSeven: '0', underFour: '0',
      lang: 'JA'
    });
    const apiUrl = `https://hoshinoresorts.com/api/rooms/vacancies/monthly?${params}`;
    https.get(apiUrl, { headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { resolve(null); }
      });
    }).on('error', reject);
  });
}

function isWeekday(dateStr) {
  const d = new Date(dateStr.replace(/\//g, '-'));
  const day = d.getDay();
  return day >= 1 && day <= 4; // 月〜木
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);

  if (parsed.pathname === '/') {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  if (parsed.pathname === '/api/vacancy') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*'
    });

    const now = new Date();
    const months = [];
    for (let i = 0; i < 3; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      months.push(`${y}/${m}/01`);
    }

    const results = [];
    for (const hotel of HOTELS) {
      const vacantDays = [];
      for (const month of months) {
        try {
          const data = await fetchVacancy(hotel.hotelId, hotel.planId, month);
          if (data && data.vacancyList) {
            for (const v of data.vacancyList) {
              if (v.vacancy > 0 && isWeekday(v.date)) {
                vacantDays.push({ date: v.date, vacancy: v.vacancy });
              }
            }
          }
        } catch (e) {}
      }
      results.push({ name: hotel.name, hotelId: hotel.hotelId, planId: hotel.planId, vacantDays });
    }

    res.end(JSON.stringify(results));
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`起動しました → http://localhost:${PORT}`);
});
