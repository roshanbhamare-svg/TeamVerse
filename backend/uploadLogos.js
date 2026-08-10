import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const games = [
  { name: 'Valorant', url: 'https://www.google.com/s2/favicons?domain=playvalorant.com&sz=128' },
  { name: 'League of Legends', url: 'https://www.google.com/s2/favicons?domain=leagueoflegends.com&sz=128' },
  { name: 'Counter-Strike 2', url: 'https://www.google.com/s2/favicons?domain=counter-strike.net&sz=128' },
  { name: 'Apex Legends', url: 'https://www.google.com/s2/favicons?domain=ea.com&sz=128' },
  { name: 'Dota 2', url: 'https://www.google.com/s2/favicons?domain=dota2.com&sz=128' },
  { name: 'PUBG', url: 'https://www.google.com/s2/favicons?domain=pubg.com&sz=128' },
  { name: 'Free Fire', url: 'https://www.google.com/s2/favicons?domain=ff.garena.com&sz=128' },
  { name: 'COD', url: 'https://www.google.com/s2/favicons?domain=callofduty.com&sz=128' },
  { name: 'GTA V', url: 'https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128' },
  { name: 'Minecraft', url: 'https://www.google.com/s2/favicons?domain=minecraft.net&sz=128' },
  { name: 'Elden Ring', url: 'https://www.google.com/s2/favicons?domain=en.bandainamcoent.eu&sz=128' },
  { name: 'RDR 2', url: 'https://www.google.com/s2/favicons?domain=rockstargames.com&sz=128' }
];

async function downloadAndUpload(game) {
  try {
    const fetch = (await import('node-fetch')).default;
    const res = await fetch(game.url);
    if (!res.ok) throw new Error(`Fetch failed: ${res.statusText}`);
    
    const buffer = await res.buffer();
    const base64 = buffer.toString('base64');
    const dataUri = `data:image/png;base64,${base64}`;

    const safeName = game.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: 'teamverse/game_logos',
      public_id: safeName,
      overwrite: true
    });
    return result.secure_url;
  } catch (e) {
    console.error(`❌ ${game.name}:`, e.message);
    return null;
  }
}

async function uploadAll() {
  const mapping = {};
  for (const game of games) {
    const url = await downloadAndUpload(game);
    if (url) mapping[game.name] = url;
  }
  console.log('\nFinal Mapping JSON:');
  console.log(JSON.stringify(mapping, null, 2));
}

uploadAll();
