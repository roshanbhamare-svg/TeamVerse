const fetch = (await import('node-fetch')).default;
const domains = ['playvalorant.com', 'leagueoflegends.com', 'counter-strike.net', 'dota2.com', 'pubg.com', 'ff.garena.com', 'callofduty.com', 'minecraft.net'];
for (const domain of domains) {
  const res = await fetch(`https://logo.clearbit.com/${domain}`);
  console.log(`${domain}: ${res.status}`);
}
