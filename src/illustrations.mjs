// Original editorial illustrations for Art & Craft, drawn as SVG and rasterized to
// WebP by src/images.mjs. All artwork here is created for this site (no third-party assets).

const C = {
  ivory: "#FAF6EF", cream: "#F3ECE0", beige: "#E6D9C4", sand: "#D9C7AA", charcoal: "#2E2A26",
  ink: "#4A433C", terracotta: "#B8644A", clay: "#C98B6B", blush: "#E8BFAE", sage: "#8FA58A",
  moss: "#6E8668", mustard: "#D2A64B", sky: "#8FA9B8", navy: "#3F5466", plum: "#8C5A6B", white: "#FFFDF9",
};

const W = 1200, H = 800;
const wrap = (bg, body, extraDefs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.18  0 0 0 0 0.16  0 0 0 0 0.14  0 0 0 0.07 0"/>
  </filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="softer" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="28"/></filter>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#2E2A26" flood-opacity="0.16"/></filter>
  ${extraDefs}
</defs>
<rect width="${W}" height="${H}" fill="${bg}"/>
${body}
<rect width="${W}" height="${H}" filter="url(#grain)"/>
</svg>`;

// ---------- reusable motifs ----------
const brush = (x, y, len, ang, handle = C.terracotta, tip = C.charcoal) => `
<g transform="translate(${x} ${y}) rotate(${ang})" filter="url(#shadow)">
  <rect x="0" y="-9" width="${len * 0.62}" height="18" rx="9" fill="${handle}"/>
  <rect x="${len * 0.6}" y="-11" width="${len * 0.16}" height="22" rx="3" fill="#B9B3AA"/>
  <path d="M${len * 0.76} -11 Q ${len * 0.95} -10 ${len} 0 Q ${len * 0.95} 10 ${len * 0.76} 11 Z" fill="${tip}"/>
</g>`;
const pencil = (x, y, len, ang, body = C.mustard) => `
<g transform="translate(${x} ${y}) rotate(${ang})" filter="url(#shadow)">
  <rect x="0" y="-11" width="${len * 0.84}" height="22" fill="${body}"/>
  <rect x="0" y="-11" width="${len * 0.84}" height="7" fill="#000" opacity="0.07"/>
  <rect x="-18" y="-11" width="20" height="22" rx="4" fill="${C.blush}"/>
  <path d="M${len * 0.84} -11 L ${len} 0 L ${len * 0.84} 11 Z" fill="#E8D3B0"/>
  <path d="M${len * 0.95} -3 L ${len} 0 L ${len * 0.95} 3 Z" fill="${C.charcoal}"/>
</g>`;
const blob = (cx, cy, r, fill, op = 0.75, f = "soft") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity="${op}" filter="url(#${f})"/>`;
const leaf = (x, y, s, ang, fill) => `<path transform="translate(${x} ${y}) rotate(${ang}) scale(${s})" d="M0 0 C 20 -30 60 -30 80 0 C 60 30 20 30 0 0 Z" fill="${fill}"/>`;
const petalFlower = (cx, cy, r, n, fill, center, rot = 0) => {
  let s = `<g transform="translate(${cx} ${cy}) rotate(${rot})">`;
  for (let i = 0; i < n; i++) s += `<ellipse cx="0" cy="${-r * 0.55}" rx="${r * 0.32}" ry="${r * 0.55}" fill="${fill}" transform="rotate(${(360 / n) * i})" opacity="0.95"/>`;
  return s + `<circle r="${r * 0.22}" fill="${center}"/></g>`;
};
const table = (fill = C.beige) => `<rect x="0" y="560" width="${W}" height="240" fill="${fill}"/>`;

// ---------- compositions ----------
const art = {};

art.hero = {
  alt: "Illustrated flat lay of a creative workspace with a watercolor painting, paint palette, brushes, colored pencils, paper flowers and a small clay pot",
  svg: wrap(C.cream, `
  <rect x="90" y="110" width="430" height="560" rx="6" fill="${C.white}" filter="url(#shadow)" transform="rotate(-4 300 390)"/>
  <g transform="rotate(-4 300 390)">
    ${blob(300, 250, 150, C.sky, 0.55, "softer")}${blob(240, 300, 90, C.blush, 0.6)}
    ${blob(380, 330, 70, C.mustard, 0.45)}
    <path d="M110 520 Q 220 410 320 470 T 520 450 L 520 670 L 110 670 Z" fill="${C.sage}" opacity="0.75"/>
    <path d="M110 580 Q 260 500 400 560 T 520 540 L 520 670 L 110 670 Z" fill="${C.moss}" opacity="0.7"/>
  </g>
  <ellipse cx="760" cy="230" rx="170" ry="120" fill="${C.white}" filter="url(#shadow)"/>
  ${[[680,200,C.terracotta],[740,175,C.mustard],[805,190,C.sage],[840,245,C.sky],[700,265,C.plum],[770,275,C.blush]].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="26" fill="${c}"/>`).join("")}
  ${brush(600, 470, 380, -18, C.terracotta)}${brush(620, 540, 340, -8, C.sage, C.ink)}${brush(650, 610, 300, 4, C.mustard)}
  ${pencil(980, 120, 260, 100, C.terracotta)}${pencil(1040, 130, 260, 96, C.sage)}${pencil(1100, 120, 260, 92, C.sky)}
  ${petalFlower(1020, 560, 80, 6, C.blush, C.mustard, 10)}${petalFlower(1110, 660, 55, 5, C.terracotta, C.cream, 30)}
  ${leaf(950, 650, 1, -30, C.sage)}
  <path d="M120 700 Q 120 640 180 640 L 260 640 Q 320 640 320 700 L 300 760 L 140 760 Z" fill="${C.clay}" filter="url(#shadow)"/>
  <ellipse cx="220" cy="645" rx="100" ry="18" fill="${C.terracotta}"/>
  `),
};

art["watercolor-painting-for-beginners"] = {
  alt: "Illustration of a watercolor landscape in progress on textured paper, with a pan palette and a round brush beside it",
  svg: wrap(C.beige, `
  <rect x="150" y="90" width="620" height="560" rx="4" fill="${C.white}" filter="url(#shadow)"/>
  ${blob(460, 230, 220, C.sky, 0.5, "softer")}${blob(560, 210, 120, C.blush, 0.55)}${blob(360, 260, 90, C.mustard, 0.35)}
  <circle cx="540" cy="250" r="46" fill="${C.mustard}" opacity="0.7" filter="url(#soft)"/>
  <path d="M170 480 Q 300 380 430 440 T 750 420 L 750 630 L 170 630 Z" fill="${C.sage}" opacity="0.7"/>
  <path d="M170 540 Q 330 470 480 520 T 750 500 L 750 630 L 170 630 Z" fill="${C.moss}" opacity="0.65"/>
  <rect x="150" y="90" width="620" height="560" rx="4" fill="none" stroke="${C.sand}" stroke-width="3"/>
  <rect x="830" y="180" width="260" height="380" rx="18" fill="${C.white}" filter="url(#shadow)"/>
  ${[C.terracotta,C.mustard,C.sage,C.sky,C.navy,C.plum,C.blush,C.charcoal].map((c,i)=>`<rect x="${855+(i%2)*115}" y="${205+Math.floor(i/2)*85}" width="95" height="65" rx="10" fill="${c}" opacity="0.9"/>`).join("")}
  ${brush(760, 690, 360, -12, C.sage)}
  `),
};

art["beginner-acrylic-painting-techniques"] = {
  alt: "Illustration of an acrylic painting on a canvas with bold layered shapes, next to paint tubes and a palette knife",
  svg: wrap(C.cream, `
  ${table()}
  <rect x="200" y="80" width="520" height="560" fill="${C.white}" filter="url(#shadow)"/>
  <rect x="225" y="105" width="470" height="510" fill="${C.navy}"/>
  <circle cx="560" cy="230" r="80" fill="${C.mustard}"/>
  <path d="M225 470 L 380 300 L 520 470 Z" fill="${C.terracotta}"/>
  <path d="M400 470 L 560 330 L 695 470 Z" fill="${C.clay}"/>
  <rect x="225" y="470" width="470" height="145" fill="${C.sage}"/>
  ${[0,1,2,3,4,5].map(i=>`<rect x="${245+i*72}" y="${520+(i%2)*30}" width="40" height="12" rx="6" fill="${C.moss}"/>`).join("")}
  <path d="M260 560 q 40 -20 80 0 t 80 0 t 80 0" stroke="${C.cream}" stroke-width="8" fill="none" opacity="0.7"/>
  ${[[820,600,C.terracotta,-10],[900,640,C.sky,8],[980,600,C.mustard,-4]].map(([x,y,c,a])=>`<g transform="translate(${x} ${y}) rotate(${a})" filter="url(#shadow)"><rect x="0" y="0" width="70" height="170" rx="10" fill="${C.white}"/><rect x="0" y="40" width="70" height="70" fill="${c}"/><rect x="20" y="-30" width="30" height="32" rx="4" fill="${C.ink}"/></g>`).join("")}
  <g transform="translate(780 470) rotate(-20)" filter="url(#shadow)"><rect x="0" y="-8" width="150" height="16" rx="8" fill="${C.ink}"/><path d="M150 -4 L 200 -14 L 310 -24 Q 330 -2 310 20 L 200 12 L 150 4 Z" fill="#B9B3AA"/></g>
  `),
};

art["color-theory-for-art-projects"] = {
  alt: "Illustration of a twelve-part painted color wheel surrounded by mixed color swatches",
  svg: (() => {
    const cols = ["#C7473A","#D06A3B","#D99A3E","#E2C24A","#AEB653","#6F9A5B","#4F8A80","#4C7898","#4E5D96","#6B5290","#8F4F84","#B04A62"];
    let segs = "";
    const cx = 470, cy = 400, R = 280, r = 120;
    for (let i = 0; i < 12; i++) {
      const a0 = (i * 30 - 105) * Math.PI / 180, a1 = ((i + 1) * 30 - 105) * Math.PI / 180;
      const p = (a, rr) => `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
      segs += `<path d="M${p(a0, r)} L ${p(a0, R)} A ${R} ${R} 0 0 1 ${p(a1, R)} L ${p(a1, r)} A ${r} ${r} 0 0 0 ${p(a0, r)} Z" fill="${cols[i]}" stroke="${C.white}" stroke-width="6"/>`;
    }
    const sw = ["#E9D8C9","#D9B79E","#C98B6B","#A95E44","#6E3C2C"].map((c,i)=>`<rect x="880" y="${150+i*100}" width="200" height="80" rx="8" fill="${c}" filter="url(#shadow)"/>`).join("");
    return wrap(C.ivory, `<circle cx="${cx}" cy="${cy}" r="${R + 30}" fill="${C.white}" filter="url(#shadow)"/>${segs}<circle cx="${cx}" cy="${cy}" r="${r - 10}" fill="${C.cream}"/>${sw}`);
  })(),
};

art["creative-paper-crafts-at-home"] = {
  alt: "Illustration of paper crafts on a table: a folded paper crane, a triangle bunting garland, a paper star and scissors",
  svg: wrap(C.cream, `
  <path d="M0 110 Q 600 220 1200 110" stroke="${C.ink}" stroke-width="3" fill="none"/>
  ${[0,1,2,3,4,5,6,7,8].map(i=>{const x=60+i*125;const y=110+Math.sin((x/1200)*Math.PI)*82;const c=[C.terracotta,C.mustard,C.sage,C.sky,C.blush][i%5];return `<path d="M${x} ${y} L ${x+90} ${y+4} L ${x+45} ${y+110} Z" fill="${c}"/>`;}).join("")}
  ${table(C.beige)}
  <g transform="translate(420 520)" filter="url(#shadow)">
    <path d="M0 0 L 140 -160 L 170 10 Z" fill="${C.terracotta}"/>
    <path d="M170 10 L 140 -160 L 260 -40 Z" fill="${C.clay}"/>
    <path d="M0 0 L 170 10 L 330 -10 L 210 70 Z" fill="${C.blush}"/>
    <path d="M330 -10 L 420 -120 L 360 20 Z" fill="${C.terracotta}"/>
    <path d="M0 0 L -80 -90 L 40 -10 Z" fill="${C.clay}"/>
  </g>
  <g transform="translate(900 470)" filter="url(#shadow)">
    ${[0,1,2,3,4].map(i=>`<path d="M0 0 L 30 -100 L 60 0 Z" fill="${i%2?C.mustard:"#E2C24A"}" transform="rotate(${i*72})"/>`).join("")}
    <circle r="22" fill="${C.mustard}"/>
  </g>
  <g transform="translate(140 640) rotate(-20)" filter="url(#shadow)">
    <path d="M0 0 L 240 -10 L 240 10 Z" fill="#B9B3AA"/><path d="M0 0 L 240 30 L 236 46 Z" fill="#A8A29A"/>
    <circle cx="-30" cy="-30" r="32" fill="none" stroke="${C.sage}" stroke-width="16"/><circle cx="-40" cy="45" r="32" fill="none" stroke="${C.sage}" stroke-width="16"/>
  </g>
  `),
};

art["easy-paper-flower-tutorial"] = {
  alt: "Illustration of handmade paper flowers in blush, terracotta and mustard arranged in a ceramic vase",
  svg: wrap(C.ivory, `
  ${table(C.cream)}
  <path d="M560 470 Q 520 300 430 230" stroke="${C.moss}" stroke-width="8" fill="none"/>
  <path d="M600 470 Q 610 260 620 180" stroke="${C.moss}" stroke-width="8" fill="none"/>
  <path d="M640 470 Q 700 300 800 250" stroke="${C.moss}" stroke-width="8" fill="none"/>
  <path d="M580 470 Q 560 360 520 330" stroke="${C.moss}" stroke-width="7" fill="none"/>
  ${leaf(560, 380, 1.2, -140, C.sage)}${leaf(640, 360, 1.1, -30, C.sage)}
  ${petalFlower(430, 230, 120, 8, C.blush, C.terracotta, 0)}${petalFlower(430, 230, 70, 8, "#F1D3C6", C.terracotta, 22)}
  ${petalFlower(620, 180, 110, 6, C.terracotta, C.mustard, 15)}
  ${petalFlower(800, 250, 100, 10, C.mustard, C.clay, 5)}${petalFlower(800, 250, 55, 10, "#E8C46E", C.clay, 18)}
  ${petalFlower(520, 330, 60, 5, C.plum, C.cream, 40)}
  <path d="M500 470 L 700 470 L 680 700 Q 600 730 520 700 Z" fill="${C.sky}" filter="url(#shadow)"/>
  <rect x="490" y="455" width="220" height="30" rx="12" fill="${C.navy}"/>
  `),
};

art["essential-art-supplies-for-beginners"] = {
  alt: "Illustration of beginner art supplies: a jar of brushes, colored pencils, a sketchbook, an eraser and paint tubes",
  svg: wrap(C.cream, `
  ${table()}
  <rect x="120" y="300" width="380" height="300" rx="10" fill="${C.navy}" filter="url(#shadow)"/>
  <rect x="140" y="300" width="360" height="300" rx="6" fill="${C.white}"/>
  <path d="M180 520 Q 260 420 330 480 T 470 440" stroke="${C.ink}" stroke-width="4" fill="none"/>
  <circle cx="380" cy="380" r="40" fill="none" stroke="${C.ink}" stroke-width="3" stroke-dasharray="6 6"/>
  ${brush(600, 330, 330, -78, C.terracotta)}${brush(650, 330, 360, -92, C.sage, C.ink)}${brush(700, 330, 320, -104, C.mustard)}
  <path d="M560 330 L 760 330 L 740 600 L 580 600 Z" fill="${C.sky}" opacity="0.85" filter="url(#shadow)"/>
  <rect x="550" y="318" width="220" height="24" rx="10" fill="${C.navy}" opacity="0.6"/>
  ${[0,1,2,3,4].map(i=>pencil(830, 620-i*34, 300, -8, [C.terracotta,C.mustard,C.sage,C.sky,C.plum][i])).join("")}
  <rect x="300" y="650" width="110" height="60" rx="10" fill="${C.blush}" filter="url(#shadow)"/>
  `),
};

art["pottery-and-air-dry-clay-for-beginners"] = {
  alt: "Illustration of hand-built clay pieces: pinch pots, a small coil vase and a wooden modeling tool",
  svg: wrap(C.ivory, `
  ${table(C.sand)}
  <g filter="url(#shadow)">
    <path d="M150 600 Q 150 440 300 440 Q 450 440 450 600 Q 300 650 150 600 Z" fill="${C.clay}"/>
    <ellipse cx="300" cy="450" rx="150" ry="36" fill="${C.terracotta}"/>
    <ellipse cx="300" cy="455" rx="120" ry="24" fill="#9E5338"/>
  </g>
  <g filter="url(#shadow)">
    ${[0,1,2,3,4,5,6,7].map(i=>`<ellipse cx="640" cy="${610-i*42}" rx="${110-Math.abs(i-4)*10}" ry="26" fill="${i%2?C.beige:"#E9DCC6"}" stroke="${C.sand}" stroke-width="3"/>`).join("")}
  </g>
  <g filter="url(#shadow)">
    <path d="M840 610 Q 830 500 960 500 Q 1090 500 1080 610 Q 960 640 840 610 Z" fill="${C.sage}"/>
    <ellipse cx="960" cy="505" rx="120" ry="26" fill="${C.moss}"/>
  </g>
  <g transform="translate(260 720) rotate(-6)" filter="url(#shadow)"><rect x="0" y="-10" width="420" height="20" rx="10" fill="#B88A5E"/><ellipse cx="430" cy="0" rx="40" ry="16" fill="#B88A5E"/></g>
  `),
};

art["diy-home-decor-recycled-materials"] = {
  alt: "Illustration of upcycled home decor: painted glass jar vases with flowers and a tin-can planter holding a green plant",
  svg: wrap(C.cream, `
  ${table()}
  <rect x="80" y="520" width="1040" height="40" fill="${C.sand}"/>
  <g filter="url(#shadow)">
    <path d="M200 300 L 340 300 L 350 530 Q 270 550 190 530 Z" fill="${C.sky}" opacity="0.7"/>
    <rect x="195" y="280" width="150" height="30" rx="6" fill="${C.white}" opacity="0.7"/>
    <path d="M190 420 L 350 420 L 350 470 L 190 470 Z" fill="${C.terracotta}" opacity="0.8"/>
  </g>
  <path d="M270 290 Q 260 180 220 120" stroke="${C.moss}" stroke-width="6" fill="none"/>${petalFlower(220, 120, 60, 7, C.blush, C.mustard)}
  <g filter="url(#shadow)">
    <path d="M430 360 L 540 360 L 548 530 Q 485 545 422 530 Z" fill="${C.sage}" opacity="0.75"/>
    <rect x="428" y="345" width="114" height="24" rx="6" fill="${C.white}" opacity="0.7"/>
  </g>
  <path d="M485 350 Q 500 250 540 200" stroke="${C.moss}" stroke-width="6" fill="none"/>${petalFlower(540, 200, 50, 6, C.mustard, C.terracotta)}
  <g filter="url(#shadow)">
    <rect x="700" y="340" width="260" height="190" fill="${C.terracotta}"/>
    ${[0,1,2,3,4,5,6].map(i=>`<rect x="${700+i*38}" y="340" width="14" height="190" fill="#000" opacity="0.06"/>`).join("")}
    <rect x="690" y="330" width="280" height="22" rx="4" fill="#B9B3AA"/>
    <path d="M720 430 Q 830 380 940 430" stroke="${C.cream}" stroke-width="10" fill="none"/>
  </g>
  ${leaf(830, 330, 1.4, -120, C.moss)}${leaf(830, 330, 1.3, -60, C.sage)}${leaf(830, 330, 1.1, -95, C.moss)}${leaf(830, 330, 1.2, -20, C.sage)}${leaf(830, 330, 1.2, -160, C.sage)}
  `),
};

art["drawing-and-sketching-techniques"] = {
  alt: "Illustration of an open sketchbook with a shaded sphere study and hatching samples, with graphite pencils alongside",
  svg: wrap(C.beige, `
  <rect x="130" y="110" width="820" height="560" rx="10" fill="${C.ink}" filter="url(#shadow)"/>
  <rect x="150" y="125" width="385" height="530" fill="${C.white}"/><rect x="545" y="125" width="385" height="530" fill="${C.white}"/>
  <defs><radialGradient id="sph" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#F4F0EA"/><stop offset="0.55" stop-color="#9A928A"/><stop offset="1" stop-color="#4A433C"/></radialGradient></defs>
  <ellipse cx="350" cy="520" rx="130" ry="26" fill="#3A342E" opacity="0.25" filter="url(#soft)"/>
  <circle cx="340" cy="380" r="130" fill="url(#sph)"/>
  ${[0,1,2,3,4,5,6,7,8,9].map(i=>`<line x1="${600+i*12}" y1="200" x2="${600+i*12+40}" y2="300" stroke="${C.ink}" stroke-width="2"/>`).join("")}
  ${[0,1,2,3,4,5,6,7,8,9].map(i=>`<line x1="${760+i*12}" y1="200" x2="${760+i*12+40}" y2="300" stroke="${C.ink}" stroke-width="2"/><line x1="${800+i*12}" y1="200" x2="${760+i*12}" y2="300" stroke="${C.ink}" stroke-width="2"/>`).join("")}
  ${Array.from({length:90},(_,i)=>`<circle cx="${600+((i*37)%140)}" cy="${360+((i*53)%110)}" r="2.4" fill="${C.ink}"/>`).join("")}
  <path d="M760 380 Q 820 330 880 380 Q 820 440 760 380" stroke="${C.ink}" stroke-width="3" fill="none"/>
  <rect x="600" y="520" width="280" height="60" fill="none" stroke="${C.ink}" stroke-width="2"/>
  ${[0,1,2,3,4,5,6].map(i=>`<rect x="${600+i*40}" y="520" width="40" height="60" fill="${C.ink}" opacity="${(i+1)/8}"/>`).join("")}
  ${pencil(980, 230, 300, 84, "#3F4A44")}${pencil(1050, 220, 300, 92, "#3F4A44")}
  `),
};

art["homemade-greeting-card-ideas"] = {
  alt: "Illustration of handmade greeting cards with layered paper hearts, a pop-up flower card and a kraft envelope",
  svg: wrap(C.ivory, `
  ${table(C.cream)}
  <g transform="rotate(-8 300 420)" filter="url(#shadow)">
    <rect x="160" y="220" width="300" height="400" rx="6" fill="#C9A980"/>
    <path d="M160 220 L 310 380 L 460 220" fill="none" stroke="#B08F66" stroke-width="4"/>
  </g>
  <g filter="url(#shadow)">
    <rect x="430" y="170" width="320" height="440" rx="6" fill="${C.white}"/>
    <rect x="460" y="200" width="260" height="380" rx="4" fill="${C.blush}"/>
    <path d="M590 470 C 470 380 500 290 560 300 C 580 303 590 320 590 335 C 590 320 600 303 620 300 C 680 290 710 380 590 470 Z" fill="${C.terracotta}"/>
    <rect x="500" y="510" width="180" height="12" rx="6" fill="${C.white}" opacity="0.8"/>
  </g>
  <g filter="url(#shadow)">
    <path d="M800 250 L 960 290 L 960 620 L 800 580 Z" fill="${C.sage}"/>
    <path d="M960 290 L 1110 250 L 1110 580 L 960 620 Z" fill="${C.white}"/>
  </g>
  <path d="M960 520 L 960 410" stroke="${C.moss}" stroke-width="6"/>${petalFlower(960, 400, 60, 6, C.mustard, C.terracotta)}
  ${leaf(960, 480, 0.7, -150, C.moss)}${leaf(960, 470, 0.7, -30, C.moss)}
  `),
};

art["introduction-to-mixed-media-art"] = {
  alt: "Illustration of a mixed media collage panel with torn paper, painted layers, stenciled dots, masking tape and a stamped motif",
  svg: wrap(C.beige, `
  <rect x="180" y="80" width="840" height="640" fill="${C.white}" filter="url(#shadow)"/>
  <rect x="210" y="110" width="780" height="580" fill="${C.cream}"/>
  ${blob(420, 300, 200, C.sky, 0.45, "softer")}${blob(780, 520, 220, C.blush, 0.55, "softer")}
  <path d="M260 160 L 560 140 L 580 360 L 300 390 Z" fill="${C.mustard}" opacity="0.75"/>
  <path d="M520 300 L 860 260 L 880 560 L 540 600 Z" fill="${C.white}" opacity="0.9"/>
  ${[0,1,2,3,4,5,6,7].map(i=>`<line x1="560" y1="${320+i*30}" x2="850" y2="${290+i*30}" stroke="${C.sky}" stroke-width="2"/>`).join("")}
  <path d="M260 450 L 470 430 L 500 660 L 280 670 Z" fill="${C.terracotta}" opacity="0.85"/>
  ${Array.from({length:30},(_,i)=>`<circle cx="${640+(i%6)*40}" cy="${170+Math.floor(i/6)*22}" r="7" fill="${C.navy}" opacity="0.8"/>`).join("")}
  <rect x="470" y="120" width="160" height="40" fill="#E9DCB8" opacity="0.85" transform="rotate(-12 550 140)"/>
  <rect x="790" y="560" width="170" height="40" fill="#E9DCB8" opacity="0.85" transform="rotate(14 875 580)"/>
  ${petalFlower(700, 430, 80, 6, "none", C.plum)}<g transform="translate(700 430)">${[0,1,2,3,4,5].map(i=>`<ellipse cx="0" cy="-44" rx="26" ry="44" fill="none" stroke="${C.plum}" stroke-width="5" transform="rotate(${i*60})"/>`).join("")}</g>
  <path d="M290 610 q 30 -40 60 0 t 60 0 t 60 0" stroke="${C.charcoal}" stroke-width="4" fill="none"/>
  `),
};

art["beginner-fabric-painting-projects"] = {
  alt: "Illustration of a canvas tote bag hand-painted with leaf and dot patterns, next to a sponge dauber and a jar of fabric paint",
  svg: wrap(C.cream, `
  ${table()}
  <path d="M400 200 Q 400 80 520 80 Q 640 80 640 200" stroke="#D8C8A8" stroke-width="26" fill="none"/>
  <path d="M300 200 L 740 200 L 780 700 L 260 700 Z" fill="#EFE5D2" filter="url(#shadow)"/>
  ${leaf(380, 360, 1.3, -30, C.sage)}${leaf(560, 300, 1.2, 20, C.moss)}${leaf(470, 480, 1.4, -10, C.terracotta)}${leaf(600, 560, 1.1, -50, C.sage)}${leaf(360, 580, 1, 10, C.mustard)}
  ${Array.from({length:14},(_,i)=>`<circle cx="${340+((i*71)%380)}" cy="${260+((i*97)%400)}" r="9" fill="${C.terracotta}" opacity="0.85"/>`).join("")}
  <g filter="url(#shadow)"><rect x="860" y="480" width="150" height="160" rx="16" fill="${C.white}"/><rect x="860" y="530" width="150" height="70" fill="${C.sage}"/><rect x="875" y="450" width="120" height="40" rx="8" fill="${C.ink}"/></g>
  <g transform="translate(1000 300) rotate(20)" filter="url(#shadow)"><rect x="-10" y="0" width="20" height="160" rx="10" fill="#B88A5E"/><ellipse cx="0" cy="170" rx="40" ry="26" fill="${C.mustard}"/></g>
  `),
};

// Category-only compositions
art["category-painting"] = {
  alt: "Illustration of a wooden easel holding a painted landscape canvas, with a palette of mixed colors",
  svg: wrap(C.ivory, `
  ${table(C.cream)}
  <g stroke="#9A7650" stroke-width="18" stroke-linecap="round"><line x1="430" y1="120" x2="330" y2="740"/><line x1="560" y1="120" x2="660" y2="740"/><line x1="495" y1="110" x2="495" y2="700"/></g>
  <rect x="300" y="160" width="400" height="320" fill="${C.white}" filter="url(#shadow)"/>
  ${blob(500, 260, 150, C.blush, 0.6, "softer")}<circle cx="590" cy="250" r="38" fill="${C.mustard}"/>
  <path d="M310 400 Q 420 320 520 370 T 690 350 L 690 470 L 310 470 Z" fill="${C.terracotta}" opacity="0.85"/>
  <path d="M310 430 Q 450 390 690 430 L 690 470 L 310 470 Z" fill="${C.moss}"/>
  <rect x="280" y="480" width="440" height="22" fill="#9A7650"/>
  <g filter="url(#shadow)"><path d="M800 520 C 800 420 1120 420 1120 530 C 1120 640 1000 640 960 610 C 930 590 900 640 860 630 C 820 620 800 580 800 520 Z" fill="#E3C9A2"/>
  ${[[860,500,C.terracotta],[920,470,C.mustard],[990,468,C.sage],[1050,490,C.sky],[1060,560,C.plum]].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="24" fill="${c}"/>`).join("")}<circle cx="900" cy="575" r="20" fill="${C.cream}"/></g>
  `),
};
art["category-creative-ideas"] = {
  alt: "Illustration of a mood board pinned with small sketches of paper flowers, a color wheel, a clay pot and paintbrushes",
  svg: wrap(C.sand, `
  <rect x="90" y="70" width="1020" height="660" rx="8" fill="${C.cream}" filter="url(#shadow)"/>
  ${[[150,120,C.white,-3],[470,110,C.blush,2],[790,125,C.white,-2],[160,420,C.sage,3],[480,420,C.white,-2],[800,410,C.mustard,2]].map(([x,y,c,a])=>`<rect x="${x}" y="${y}" width="260" height="250" fill="${c}" transform="rotate(${a} ${x+130} ${y+125})" filter="url(#shadow)"/>`).join("")}
  ${petalFlower(280, 245, 80, 7, C.terracotta, C.mustard)}
  <g transform="translate(600 235)">${[C.terracotta,C.mustard,C.sage,C.sky,C.plum,C.blush].map((c,i)=>`<path d="M0 0 L ${90*Math.cos(i*Math.PI/3)} ${90*Math.sin(i*Math.PI/3)} A 90 90 0 0 1 ${90*Math.cos((i+1)*Math.PI/3)} ${90*Math.sin((i+1)*Math.PI/3)} Z" fill="${c}"/>`).join("")}<circle r="28" fill="${C.white}"/></g>
  ${brush(840, 300, 220, -30, C.terracotta)}${brush(850, 230, 200, -30, C.navy)}
  <path d="M230 620 Q 230 520 290 520 Q 350 520 350 620 Q 290 640 230 620 Z" fill="${C.clay}"/>
  ${pencil(520, 520, 210, 12, C.terracotta)}${pencil(520, 580, 210, -6, C.sky)}
  <path d="M850 600 L 930 500 L 1010 600 Z" fill="${C.terracotta}"/><path d="M870 600 L 990 600 L 960 640 L 900 640 Z" fill="${C.navy}"/>
  ${[[280,135],[600,125],[920,140],[290,435],[610,435],[930,425]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="10" fill="${C.terracotta}"/>`).join("")}
  `),
};

// Category image mapping (reuses article artwork where it represents the section).
export const categoryImage = {
  "art-techniques": "color-theory-for-art-projects",
  "diy-projects": "diy-home-decor-recycled-materials",
  "paper-crafts": "creative-paper-crafts-at-home",
  painting: "category-painting",
  "drawing-sketching": "drawing-and-sketching-techniques",
  "pottery-clay": "pottery-and-air-dry-clay-for-beginners",
  "mixed-media": "introduction-to-mixed-media-art",
  "art-supplies": "essential-art-supplies-for-beginners",
  "creative-ideas": "category-creative-ideas",
};

export default art;
