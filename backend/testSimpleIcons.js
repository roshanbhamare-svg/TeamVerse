const fetch = (await import('node-fetch')).default;
const slugs = ['valorant', 'leagueoflegends', 'counterstrike', 'dota2', 'pubg', 'minecraft'];
for (const slug of slugs) {
  const res = await fetch(`https://cdn.simpleicons.org/${slug}`);
  console.log(`${slug}: ${res.status}`);
}
