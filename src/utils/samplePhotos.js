/**
 * Generates crisp 9:16 vertical editorial sample photos using an offscreen Canvas
 * so users can test live beat-synced playback and export in one click.
 */

const SAMPLE_SCENES = [
  { title: 'NEON TOKYO', subtitle: '01 · Midnight Walk', c1: '#1E1B4B', c2: '#7C3AED', c3: '#EC4899' },
  { title: 'GOLDEN HOUR', subtitle: '02 · Rooftop View', c1: '#451A03', c2: '#D97706', c3: '#F59E0B' },
  { title: 'STUDIO DESK', subtitle: '03 · Late Night Build', c1: '#090D16', c2: '#4F46E5', c3: '#06B6D4' },
  { title: 'COASTAL MIST', subtitle: '04 · Pacific Highway', c1: '#042F2E', c2: '#0D9488', c3: '#38BDF8' },
  { title: 'CITY TRANSIT', subtitle: '05 · Motion Blur', c1: '#18181B', c2: '#6366F1', c3: '#A855F7' },
  { title: 'COFFEE RITUAL', subtitle: '06 · Morning Pour', c1: '#271710', c2: '#9A3412', c3: '#FBBF24' },
  { title: 'ROOFTOP LIGHTS', subtitle: '07 · Downtown Skyline', c1: '#0F172A', c2: '#3B82F6', c3: '#8B5CF6' },
  { title: 'ALPINE RIDGE', subtitle: '08 · Dawn Ascent', c1: '#0C1427', c2: '#0284C7', c3: '#34D399' },
  { title: 'VINYL & SYNTH', subtitle: '09 · Analog Session', c1: '#2E1065', c2: '#9333EA', c3: '#F43F5E' },
  { title: 'RAINY GLASS', subtitle: '10 · Window Reflections', c1: '#090A0F', c2: '#312E81', c3: '#60A5FA' },
  { title: 'SKATE PARK', subtitle: '11 · Sunset Silhouette', c1: '#3B0764', c2: '#DB2777', c3: '#FB923C' },
  { title: 'AFTERGLOW', subtitle: '12 · Final Frame', c1: '#020617', c2: '#4338CA', c3: '#C084FC' },
  { title: 'METRO TUNNEL', subtitle: '13 · Light Trails', c1: '#111827', c2: '#7C3AED', c3: '#22D3EE' },
  { title: 'DESERT DUSK', subtitle: '14 · Horizon Line', c1: '#4C0519', c2: '#E11D48', c3: '#F59E0B' },
  { title: 'GALLERY WALL', subtitle: '15 · Minimalist Form', c1: '#1E293B', c2: '#64748B', c3: '#A78BFA' },
  { title: 'ENCORE', subtitle: '16 · Loop Point', c1: '#09090B', c2: '#6366F1', c3: '#10B981' },
];

export function generateSampleGallery(count = 12) {
  const results = [];
  for (let i = 0; i < count; i += 1) {
    const scene = SAMPLE_SCENES[i % SAMPLE_SCENES.length];
    const canvas = document.createElement('canvas');
    canvas.width = 540;
    canvas.height = 960;
    const ctx = canvas.getContext('2d');

    // Rich vertical editorial gradient
    const bg = ctx.createLinearGradient(0, 0, 540, 960);
    bg.addColorStop(0, scene.c1);
    bg.addColorStop(0.55, scene.c2);
    bg.addColorStop(1, scene.c3);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 540, 960);

    // Abstract lens flare / sun orb
    const orbX = 120 + ((i * 137) % 300);
    const orbY = 220 + ((i * 97) % 340);
    const glow = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, 240);
    glow.addColorStop(0, 'rgba(255,255,255,0.55)');
    glow.addColorStop(0.35, 'rgba(255,255,255,0.18)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 540, 960);

    // Horizon / architectural silhouette shapes
    ctx.fillStyle = 'rgba(8, 9, 14, 0.34)';
    ctx.beginPath();
    ctx.moveTo(0, 680 + (i % 3) * 35);
    ctx.quadraticCurveTo(270, 560 + (i % 4) * 25, 540, 660 + (i % 2) * 40);
    ctx.lineTo(540, 960);
    ctx.lineTo(0, 960);
    ctx.closePath();
    ctx.fill();

    // Subtle film frame border
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 492, 912);

    // Editorial typography stamp
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    ctx.fillText(scene.subtitle.toUpperCase(), 48, 86);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 44px Inter, system-ui, sans-serif';
    ctx.fillText(scene.title, 48, 140);

    results.push({
      photoUrl: canvas.toDataURL('image/jpeg', 0.88),
      photoName: `${scene.title.toLowerCase().replace(/\s+/g, '-')}.jpg`,
    });
  }
  return results;
}
