const https = require('https');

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
  return new Promise((resolve) => {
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
        catch { resolve(null); }
      });
    }).on('error', () => resolve(null));
  });
}

function isWeekday(dateStr) {
  const d = new Date(dateStr.replace(/\//g, '-'));
  const day = d.getDay();
  return day >= 1 && day <= 4;
}

function getMonths() {
  const now = new Date();
  return [0, 1, 2].map(i => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/01`;
  });
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const months = getMonths();

  const results = await Promise.all(HOTELS.map(async (hotel) => {
    const monthResults = await Promise.all(
      months.map(m => fetchVacancy(hotel.hotelId, hotel.planId, m))
    );
    const vacantDays = monthResults
      .flatMap(data => (data && data.vacancyList) ? data.vacancyList : [])
      .filter(v => v.vacancy > 0 && isWeekday(v.date))
      .map(v => ({ date: v.date, vacancy: v.vacancy }));

    return { name: hotel.name, hotelId: hotel.hotelId, planId: hotel.planId, vacantDays };
  }));

  res.status(200).json(results);
};
