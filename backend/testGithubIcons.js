const fetch = (await import('node-fetch')).default;
const icons = ['valorant', 'league-of-legends', 'csgo', 'apex-legends', 'dota-2', 'pubg', 'call-of-duty', 'minecraft'];
for (const icon of icons) {
  const url = `https://raw.githubusercontent.com/walkxcode/dashboard-icons/main/png/${icon}.png`;
  const res = await fetch(url);
  console.log(`${icon}: ${res.status}`);
}
