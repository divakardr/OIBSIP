import React from 'react';

const VEGGIE_POSITIONS = [
  { x: 155, y: 112, r: 12 },
  { x: 245, y: 118, r: -28 },
  { x: 120, y: 190, r: 42 },
  { x: 200, y: 175, r: -10 },
  { x: 278, y: 195, r: 22 },
  { x: 145, y: 265, r: -35 },
  { x: 222, y: 275, r: 18 },
  { x: 268, y: 248, r: -12 },
  { x: 195, y: 132, r: 65 },
  { x: 162, y: 215, r: -55 },
  { x: 238, y: 215, r: 30 },
  { x: 192, y: 242, r: 8 },
];

function renderVeggie(slug, idx) {
  const pos = VEGGIE_POSITIONS[idx % VEGGIE_POSITIONS.length];
  const transform = `translate(${pos.x}, ${pos.y}) rotate(${pos.r})`;

  if (slug.includes('olive')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <circle r="9" fill="#2B262D" />
        <circle r="4" fill="#FFF3CF" />
      </g>
    );
  }
  if (slug.includes('tomato')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <circle r="11" fill="#D9381E" />
        <circle r="7.5" fill="#F26444" opacity="0.7" />
        <circle cx="-2.5" cy="-2" r="1.4" fill="#FFE082" />
        <circle cx="2.5" cy="2" r="1.4" fill="#FFE082" />
      </g>
    );
  }
  if (slug.includes('pepper')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <path
          d="M -11 -4 Q 0 -10 11 -4 L 8 4 Q 0 -1 -8 4 Z"
          fill={idx % 2 === 0 ? '#E03E2D' : '#F4B400'}
        />
      </g>
    );
  }
  if (slug.includes('onion')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <path d="M -12 0 A 12 8 0 0 1 12 0" fill="none" stroke="#8E4162" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M -7 2 A 7 4.5 0 0 1 7 2" fill="none" stroke="#D5A6BD" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  }
  if (slug.includes('corn')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <circle cx="-4" cy="-3" r="4" fill="#F4C430" />
        <circle cx="4" cy="-1" r="4" fill="#EAB308" />
        <circle cx="0" cy="4" r="3.8" fill="#FACC15" />
      </g>
    );
  }
  if (slug.includes('mushroom')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <path d="M -10 2 A 10 9 0 0 1 10 2 Z" fill="#A6907C" />
        <rect x="-3.5" y="1.5" width="7" height="7" rx="2" fill="#D5C4B2" />
      </g>
    );
  }
  if (slug.includes('jalapeno')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <circle r="9" fill="#3F6A2E" />
        <circle r="6" fill="#6D9B52" />
        <circle r="2.2" fill="#E7F0C3" />
      </g>
    );
  }
  if (slug.includes('spinach') || slug.includes('basil')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <path
          d="M 0 -11 C 9 -6, 10 6, 0 11 C -10 6, -9 -6, 0 -11 Z"
          fill={slug.includes('basil') ? '#3A8247' : '#2E6F40'}
        />
        <path d="M 0 -8 L 0 8" stroke="#A7D7A9" strokeWidth="1.2" opacity="0.6" />
      </g>
    );
  }
  if (slug.includes('garlic')) {
    return (
      <g key={`${slug}-${idx}`} transform={transform}>
        <ellipse rx="7" ry="5" fill="#E7CFA4" />
        <ellipse rx="4.5" ry="2.8" cy="-1" fill="#F6E9CE" />
      </g>
    );
  }
  return (
    <g key={`${slug}-${idx}`} transform={transform}>
      <circle r="7" fill="#4E7A3E" />
    </g>
  );
}

export default function PizzaPreviewSVG({ base, sauce, cheese, veggies = [], size = 'Medium' }) {
  const scale = size === 'Regular' ? 0.86 : size === 'Large' ? 1.04 : 0.96;
  const crustColor = base?.colorHex || '#E5B97E';
  const sauceColor = sauce?.colorHex || '#D45743';
  const cheeseColor = cheese?.colorHex || '#FFF3CC';

  return (
    <div className="relative flex items-center justify-center">
      <svg
        viewBox="0 0 400 400"
        className="w-full max-w-[340px] drop-shadow-xl transition-transform duration-300"
        style={{ transform: `scale(${scale})` }}
        role="img"
        aria-label="Live custom pizza preview"
      >
        {/* Wooden peel board */}
        <defs>
          <radialGradient id="crustGrad" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor={crustColor} />
            <stop offset="82%" stopColor={crustColor} />
            <stop offset="100%" stopColor="#9A6B3A" />
          </radialGradient>
          <radialGradient id="cheeseGrad" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
            <stop offset="100%" stopColor={cheeseColor} stopOpacity="0.95" />
          </radialGradient>
        </defs>

        <circle cx="200" cy="200" r="186" fill="#D9C3A3" opacity="0.45" />
        <circle cx="200" cy="200" r="174" fill="#EFE8DC" stroke="#DFD3C3" strokeWidth="2" />

        {/* Pizza Base / Crust */}
        <circle cx="200" cy="200" r="152" fill="url(#crustGrad)" />
        {/* Blistered crust char spots */}
        <ellipse cx="95" cy="118" rx="9" ry="5" fill="#6F4518" opacity="0.42" transform="rotate(-35 95 118)" />
        <ellipse cx="305" cy="132" rx="11" ry="4.5" fill="#6F4518" opacity="0.38" transform="rotate(42 305 132)" />
        <ellipse cx="118" cy="302" rx="10" ry="5" fill="#6F4518" opacity="0.35" transform="rotate(28 118 302)" />
        <ellipse cx="290" cy="285" rx="8" ry="4" fill="#6F4518" opacity="0.4" transform="rotate(-48 290 285)" />
        <ellipse cx="205" cy="60" rx="10" ry="4" fill="#6F4518" opacity="0.35" />

        {/* Sauce layer */}
        {sauce ? (
          <circle cx="200" cy="200" r="130" fill={sauceColor} className="transition-colors duration-300" />
        ) : (
          <circle cx="200" cy="200" r="130" fill={crustColor} opacity="0.55" />
        )}

        {/* Cheese layer */}
        {cheese && (
          <g className="transition-opacity duration-300">
            <circle cx="200" cy="200" r="121" fill={cheeseColor} opacity="0.93" />
            <circle cx="200" cy="200" r="121" fill="url(#cheeseGrad)" />
            {/* Melted cheese pools */}
            <circle cx="150" cy="152" r="22" fill="#FFFDF5" opacity="0.55" />
            <circle cx="250" cy="160" r="26" fill="#FFFDF5" opacity="0.48" />
            <circle cx="168" cy="248" r="24" fill="#FFFDF5" opacity="0.5" />
            <circle cx="242" cy="242" r="20" fill="#FFFDF5" opacity="0.45" />
          </g>
        )}

        {/* Slice guide lines */}
        <g stroke="#000000" strokeOpacity="0.06" strokeWidth="1.5">
          <line x1="200" y1="50" x2="200" y2="350" />
          <line x1="50" y1="200" x2="350" y2="200" />
          <line x1="94" y1="94" x2="306" y2="306" />
          <line x1="306" y1="94" x2="94" y2="306" />
        </g>

        {/* Vegetables layer */}
        {veggies.map((veg, vegIdx) => {
          const slug = veg.slug || veg.name.toLowerCase();
          return [0, 1, 2].map((copy) => renderVeggie(slug, vegIdx * 3 + copy));
        })}
      </svg>
    </div>
  );
}
