import { useEffect, useState, type CSSProperties } from 'react';

type Species = 'whale' | 'shark' | 'clownfish' | 'reef' | 'angler' | 'viper';
function FishArt({ species }: { species: Species }) {
  return <svg viewBox="0 0 160 80" className={'fish-art fish-' + species} aria-hidden="true" focusable="false">
    {species === 'whale' ? <>
      <path className="fish-tail" d="M39 45Q23 24 9 27L17 43 7 56Q23 60 39 45Z"/>
      <path d="M31 44Q45 26 77 27Q109 16 132 26Q149 33 148 47Q146 64 116 65Q60 68 31 44Z"/>
      <path className="fish-belly" d="M54 49Q94 65 141 50Q126 69 86 60Z"/>
      <path d="M79 46Q76 63 64 66L66 49Z"/>
      <path className="fish-detail" d="M128 51q9 3 15-2m-35 8 2 4m5-5 2 4"/>
      <circle className="fish-eye" cx="132" cy="37" r="2"/>
    </> : species === 'shark' ? <>
      <path className="fish-tail" d="M39 43 13 17 18 42 9 59Z"/>
      <path d="M31 43Q65 28 106 33L150 43Q131 50 108 51Q69 62 31 43Z"/>
      <path d="M69 35 83 13 91 36M79 49 92 66 98 49Z"/>
      <path className="fish-belly" d="M48 46Q93 58 141 45Q106 59 48 46Z"/>
      <path className="fish-detail" d="m108 39-2 7m-4-6-2 7m-4-6-2 6"/>
      <circle className="fish-eye" cx="132" cy="39" r="1.6"/>
    </> : species === 'clownfish' ? <>
      <path className="fish-tail" d="M47 41 20 25Q14 40 20 56Z"/>
      <path d="M41 41Q60 20 95 25Q120 23 135 40Q126 58 98 57Q65 62 41 41Z"/>
      <path d="M65 27 78 18 99 23 107 28M76 55 87 63 107 55Z"/>
      <path className="clown-stripe" d="M58 29Q64 41 59 53L66 56Q73 41 66 26ZM98 25Q91 40 99 57L107 54Q100 40 106 27ZM38 35l5 6-5 6 5 4 7-10-7-10Z"/>
      <circle className="fish-eye" cx="121" cy="36" r="2"/>
      <path className="fish-detail" d="M127 45q4 1 6-2"/>
    </> : species === 'angler' ? <>
      <path className="fish-tail" d="M47 45 18 31 23 45 17 58Z"/>
      <path d="M40 45Q48 25 78 27Q104 22 120 34L136 49 120 60Q101 67 77 60Q50 62 40 45Z"/>
      <path d="m66 30 10-10 12 9m-17 29 12 9 10-7Z"/>
      <path className="angler-mouth" d="M118 38 133 49 115 56Q122 47 118 38Z"/>
      <path className="deep-teeth" d="m121 42 3 6 3-3m-7 8 4-5 3 4"/>
      <path className="angler-lure" d="M89 29Q87 7 109 10Q124 11 126 22"/>
      <circle className="lure-halo" cx="126" cy="22" r="8"/>
      <circle className="lure-light" cx="126" cy="22" r="3"/>
      <circle className="lure-light" cx="109" cy="37" r="1.8"/>
    </> : species === 'viper' ? <>
      <path className="fish-tail" d="M43 42 14 27 20 42 13 55Z"/>
      <path d="M35 42Q73 29 111 33L142 43 125 46 141 51Q111 59 77 50Z"/>
      <path d="m69 35 16-12 9 11m-6 17 14 10 7-10Z"/>
      <path className="deep-teeth" d="m125 39 3 7 4-5m-7 10 4-5 3 5"/>
      <circle className="lure-light" cx="124" cy="37" r="2"/>
      {[65, 75, 85, 95, 105].map(x => <circle key={x} className="deep-photophore" cx={x} cy="47" r="1.3"/>)}
    </> : <>
      <path className="fish-tail" d="M49 40 24 24 28 40 23 55Z"/>
      <path d="M43 40Q74 18 113 32L136 40Q108 61 74 52Z"/>
      <path d="m75 29 13-12 9 13m-14 22 10 10 8-12Z"/>
      <circle className="fish-eye" cx="119" cy="36" r="1.8"/>
    </>}
  </svg>;
}
const swimmers: { species: Species; top: string; size: string; duration: number; delay: number; left?: boolean; rest: string }[] = [
  { species: 'whale', top: '12%', size: 'clamp(130px,17vw,220px)', duration: 72, delay: -12, rest: '9%' },
  { species: 'shark', top: '67%', size: 'clamp(110px,14vw,180px)', duration: 57, delay: -36, left: true, rest: '72%' },
  { species: 'clownfish', top: '43%', size: 'clamp(58px,6vw,86px)', duration: 43, delay: -5, rest: '5%' },
  { species: 'clownfish', top: '78%', size: 'clamp(42px,4vw,61px)', duration: 49, delay: -28, left: true, rest: '84%' },
  { species: 'reef', top: '28%', size: '52px', duration: 51, delay: -38, rest: '82%' },
  { species: 'reef', top: '32%', size: '37px', duration: 51, delay: -36, rest: '88%' },
  { species: 'reef', top: '25%', size: '32px', duration: 51, delay: -35, rest: '91%' },
  { species: 'angler', top: '73%', size: 'clamp(75px,8vw,115px)', duration: 83, delay: -24, rest: '12%' },
  { species: 'viper', top: '89%', size: 'clamp(70px,8vw,110px)', duration: 68, delay: -49, left: true, rest: '78%' },
  { species: 'reef', top: '84%', size: '46px', duration: 62, delay: -16, left: true, rest: '20%' },
];
export function OceanLife() {
  const [paused, setPaused] = useState(document.hidden);
  useEffect(() => {
    const update = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return <div className={'ocean-life' + (paused ? ' paused' : '')} aria-hidden="true">
    {swimmers.map((fish, index) => <div key={index} className={'ocean-swimmer species-' + fish.species + (fish.left ? ' swims-left' : '')} style={{ top: fish.top, width: fish.size, '--swim-duration': fish.duration + 's', '--swim-delay': fish.delay + 's', '--rest': fish.rest, '--bob-delay': -index * 1.3 + 's' } as CSSProperties}><div className="fish-bob"><FishArt species={fish.species}/></div></div>)}
  </div>;
}
