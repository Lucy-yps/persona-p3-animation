// Local coordinates are centred on the 360 × 250 glass, not the cabinet.
// One drawing serves as both the animated TV and the replay button.
const bands = ['#e71e11','#fff','#477500','#c9ed00','#fff','#fff345','#ffaf00','#ff6e00',
  '#ffff69','#009e47','#fff','#f56000','#ffdf00','#fff','#42f8fc','#d7f400','#427600','#fff'];
const beam = bands.map((fill, i) =>
  `<path fill="${fill}" d="M-10 -2L510 ${i*9-81}v10Z"/>`
).join('');

export function television(id) {
  return `
  <defs>
    <path id="${id}-screen" d="M-164 -120Q0 -129 164 -120Q171 -120 172 -113Q189 0 172 113Q171 120 164 120Q0 129 -164 120Q-171 120 -172 113Q-189 0 -172 -113Q-171 -120 -164 -120Z"/>
    <clipPath id="${id}-glass"><use href="#${id}-screen"/></clipPath>
    <pattern id="${id}-grid" width="60" height="42" patternUnits="userSpaceOnUse">
      <rect width="60" height="42" fill="#ffdc20"/>
      <rect x="1" y="1" width="58" height="40" rx="5" fill="#fffc37"/>
      <rect x="2" y="2" width="56" height="38" rx="4" fill="#fff" opacity=".12"/>
    </pattern>
    <g id="${id}-rays">${beam}</g>
    <path id="${id}-shine" d="M0 -27Q2 -3 26 0Q3 2 0 27Q-2 2 -26 0Q-3 -2 0 -27"/>
    <g id="${id}-type" font-family="Georgia, Times New Roman, serif" font-weight="bold" text-anchor="middle">
      <text x="-5" y="3" font-size="136" letter-spacing="5" textLength="222" lengthAdjust="spacingAndGlyphs">MY</text>
      <text y="68" font-size="82" letter-spacing="2" textLength="280" lengthAdjust="spacingAndGlyphs">WORKS</text>
    </g>
    <g id="${id}-title" transform="translate(0 5) rotate(-11) skewX(-10) scale(1 .94)" stroke-linejoin="round" paint-order="stroke fill">
      <use href="#${id}-type" stroke="black" stroke-width="32" y="4"/>
      <use href="#${id}-type" stroke="#ffda00" stroke-width="27" y="4"/>
      <use href="#${id}-type" stroke="black" stroke-width="17" y="5"/>
      <use href="#${id}-type" stroke="black" stroke-width="12"/>
      <use href="#${id}-type" stroke="white" stroke-width=".75" fill="white"/>
      <g fill="white" stroke="black" stroke-width="2">
        <use href="#${id}-shine" transform="translate(106 -53) scale(1.13)"/>
        <use href="#${id}-shine" transform="translate(-119 -7) scale(.89)"/>
        <use href="#${id}-shine" transform="translate(66 10) scale(.47)"/>
      </g>
    </g>
  </defs>
  <g class="television">
    <g class="aerial" fill="black">
      <path fill-rule="evenodd" d="M0 -152L-105 -224Q-119 -236 -99 -237L-48 -238Q-34 -238 -27 -225L9 -158ZM-76 -219L-5 -162L-39 -213Q-42 -219 -52 -219Z
        M29 -161L77 -285Q83 -302 106 -300L186 -283Q205 -277 185 -260L57 -152ZM49 -165L144 -254L112 -261Q100 -264 94 -252Z"/>
      <path d="M-32 -145A57 41 0 0 1 81 -145Z"/>
    </g>
    <g class="cabinet" fill="black">
      <path d="M-120 145L-136 207Q-138 215 -130 215H-120Q-115 215 -111 209L-70 145M143 145L184 209Q188 215 193 215H204Q212 215 210 207L194 145"/>
      <path d="M-178 -149Q38 -159 254 -149Q269 -149 271 -135Q291 0 271 135Q269 149 254 149Q38 159 -178 149Q-192 149 -194 135Q-215 0 -194 -135Q-192 -149 -178 -149Z"/>
      <g fill="white" transform="rotate(1 226 0)">
        ${Array.from({length:7},(_,i)=>`<rect x="189" y="${i*14-108}" width="66" height="9" rx="3"/>`).join('')}
        <g stroke="white" stroke-width="4" fill="black">
          <circle cx="207" cy="11" r="9"/><circle cx="238" cy="11" r="9"/>
        </g>
        <circle cx="207" cy="11" r="5"/><circle cx="238" cy="11" r="5"/>
        <circle cx="222" cy="86" r="33" stroke="white" stroke-width="5" stroke-dasharray="6.48"/>
        <circle cx="222" cy="86" r="21" stroke="black" stroke-width="6"/>
      </g>
    </g>
    <g clip-path="url(#${id}-glass)">
      <use href="#${id}-screen" fill="url(#${id}-grid)"/>
      <g class="rainbow">
        <use href="#${id}-rays" transform="translate(-279 126) rotate(-14) scale(1 .5)"/>
        <use href="#${id}-rays" transform="translate(198 104) rotate(205) scale(1 1.3)"/>
      </g>
      <rect class="sync" x="-181" y="-126" width="362" height="252" visibility="hidden"/>
      <g class="roll">
        <use href="#${id}-title"/>
        <use href="#${id}-title" y="-260" class="echo" visibility="hidden"/>
      </g>
    </g>
  </g>`;
}

// Both wings pivot around the body. Separate glass cells keep the veins crisp in close-up.
export const butterfly = `
  <defs>
    <linearGradient id="forewing" x1="0%" y1="85%" x2="85%" y2="8%">
      <stop stop-color="#4800da"/><stop offset=".28" stop-color="#a572ff"/>
      <stop offset=".65" stop-color="#14fffd"/><stop offset="1" stop-color="#04baee"/>
    </linearGradient>
    <linearGradient id="hindwing" x1="0%" y1="8%" x2="100%" y2="80%">
      <stop stop-color="#4100c4"/><stop offset=".4" stop-color="#ea32ff"/><stop offset=".82" stop-color="#69deff"/><stop offset="1" stop-color="#00fff5"/>
    </linearGradient>
    <g id="wing" fill="#030215">
      <path d="M0 1Q40 2 78 14C96 24 80 41 72 48Q75 55 62 61Q46 69 42 86C38 96 42 107 34 113C28 102 35 87 31 75C28 66 17 63 14 50Z"/>
      <path d="M0 1C18 -45 116 -96 151 -98Q163 -76 135 -34Q115 -5 94 9Q97 24 78 28Q50 31 0 1Z"/>
      <g fill="url(#forewing)" style="opacity:var(--cells,1)">
        <path d="M3 -2Q56 -65 129 -86L72 -47Q58 -42 3 -2Z"/>
        <path d="M5 -1L75 -46Q110 -64 115 -56L95 -33Q70 -15 5 -1Z"/>
        <path d="M9 1L85 -26Q91 -12 77 -7Q44 3 9 1Z"/>
      </g>
      <g fill="url(#hindwing)" style="opacity:var(--cells,1)">
        <path d="M7 4Q51 3 66 11Q74 16 64 22Z"/>
        <path d="M6 4Q74 22 59 31C52 39 19 16 6 4Z"/>
        <path d="M9 8L49 35Q47 41 38 39Q24 31 9 8Z"/>
      </g>
      <g fill="#02fff4" style="opacity:var(--cells,1)">
        <path d="M104 -19Q103 -31 118 -37Q121 -26 104 -19M87 -1Q88 -9 98 -12Q98 -4 87 -1M49 46Q39 45 40 54Q49 58 49 46"/>
        <ellipse cx="134" cy="-68" rx="3" ry="9" transform="rotate(37 134 -68)"/>
        <circle cx="143" cy="-82" r="2.6"/><circle cx="68" cy="39" r="3.3"/>
      </g>
    </g>
  </defs>
  <g class="butterfly">
    <use class="left" href="#wing"/><use class="right" href="#wing"/>
    <ellipse cy="3" rx="4.5" ry="23" fill="#020114"/>
    <path d="M0 -12Q-3 -26 -14 -30M0 -11Q4 -26 15 -30" fill="none" stroke="#020114" stroke-width="1.8"/>
  </g>`;
