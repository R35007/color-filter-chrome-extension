(function initializeFilters(global) {
  const colorPresets = {
    "teal-white": [
      [0.03, 1],
      [0.57, 1],
      [0.49, 1],
    ],
    "teal-lightgreen": [
      [0.03, 0.8],
      [0.57, 1],
      [0.49, 0.53],
    ],
    sepia: [
      [0.26, 0.95],
      [0.19, 0.78],
      [0.11, 0.59],
    ],
    "purple-sepia": [
      [0.43, 0.97],
      [0.06, 0.88],
      [0.37, 0.79],
    ],
    "cherry-icecream": [
      [0.84, 1],
      [0.05, 0.94],
      [0.37, 0.61],
    ],
    sea: [
      [0.02, 0.13, 0.8],
      [0.02, 0.47, 0.97],
      [0.26, 0.52, 0.48],
    ],
    "warm-sea": [
      [0.29, 0.01, 0.97],
      [0.12, 0.52, 0.94],
      [0.37, 0.59, 0.47],
    ],
    "spring-grass": [
      [0, 0.38, 0.92],
      [0.5, 0.8, 1],
      [0.5, 0.56, 0.74],
    ],
    "red-sunset-with-purple": [
      [0.52, 0.86, 0.97],
      [0, 0.08, 0.81],
      [0.51, 0.24, 0.05],
    ],
    "red-sunset": [
      [0.27, 0.86, 0.97],
      [0.01, 0.08, 0.81],
      [0.02, 0.24, 0.05],
    ],
    "gold-sunset": [
      [0.27, 0.86, 1],
      [0.01, 0.31, 0.95],
      [0.02, 0.02, 0.02],
    ],
    "dark-crimson-sepia": [
      [0.01, 0.52, 0.97],
      [0, 0.05, 0.81],
      [0.02, 0.29, 0.61],
    ],
    "dark-blue-sepia": [
      [0.29, 0.15, 0.97],
      [0.04, 0.39, 0.93],
      [0.32, 0.52, 0.73],
    ],
    "blackCurrant-and-mint": [
      [0.75, 0.53],
      [0.25, 0.97],
      [0.64, 0.77],
    ],
    "dark-green-sepia": [
      [0.25, 0.39, 0.96],
      [0.16, 0.52, 0.97],
      [0.06, 0.39, 0.78],
    ],
    "x-rays": [
      [0.98, 0.3, 0.25],
      [1, 0.44, 0.24],
      [0.91, 0.62, 0.39],
    ],
    "warm-x-rays": [
      [0.98, 0.75, 0.51],
      [1, 0.45, 0.11],
      [0.91, 0.39, 0.29],
    ],
    "golden-x-rays": [
      [0.98, 1, 0.94],
      [1, 0.98, 0.44],
      [0.91, 0.43, 0.02],
    ],
    "purple-warm": [
      [0.52, 0.97, 1],
      [0, 0.62, 1],
      [0.51, 0.39, 0.89],
    ],
    "green-pink-acid": [
      [1, 0.98, 0.1],
      [0.17, 1, 0.82],
      [0.7, 0.84, 0.67],
    ],
    "yellow-blue-acid": [
      [0.01, 0.97, 0.89],
      [0.38, 1, 1],
      [1, 0.89, 0.01],
    ],
    thermal: [
      [0.04, 0.12, 0.98],
      [0.02, 0.82, 0.99],
      [0.16, 0.18, 0.12],
    ],
  };

  const FILTERS = [
    { id: "none", label: "None" },
    { id: "sepia", label: "Sepia" },
    { id: "teal-white", label: "Teal white" },
    { id: "teal-lightgreen", label: "Teal light green" },
    { id: "warm-sea", label: "Warm sea" },
    { id: "sea", label: "Sea" },
    { id: "red-sunset", label: "Red sunset" },
    { id: "dark-blue-sepia", label: "Dark blue sepia" },
    { id: "dark-green-sepia", label: "Dark green sepia" },
    { id: "thermal", label: "Thermal" },
    { id: "purple-sepia", label: "Purple sepia" },
    { id: "cherry-icecream", label: "Cherry ice cream" },
    { id: "spring-grass", label: "Spring grass" },
    { id: "red-sunset-with-purple", label: "Red sunset with purple" },
    { id: "gold-sunset", label: "Gold sunset" },
    { id: "dark-crimson-sepia", label: "Dark crimson sepia" },
    { id: "blackCurrant-and-mint", label: "Blackcurrant and mint" },
    { id: "x-rays", label: "X-rays" },
    { id: "warm-x-rays", label: "Warm X-rays" },
    { id: "golden-x-rays", label: "Golden X-rays" },
    { id: "purple-warm", label: "Purple warm" },
    { id: "green-pink-acid", label: "Green pink acid" },
    { id: "yellow-blue-acid", label: "Yellow blue acid" },
    { id: "posterize", label: "Posterize" },
    { id: "turbulence", label: "Turbulence", heavy: true },
    { id: "noise", label: "Noise", heavy: true },
    { id: "grain", label: "Grain", heavy: true },
    { id: "halftone", label: "Halftone", heavy: true },
    { id: "oil-paint", label: "Oil paint", heavy: true },
    { id: "prism-glitch", label: "Prism glitch", heavy: true },
    { id: "neon-glow", label: "Neon glow", heavy: true },
    { id: "drops", label: "Drops", heavy: true },
    { id: "fluffy", label: "Fluffy", heavy: true },
  ];

  function escapeXml(value) {
    return String(value).replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&apos;",
        })[character],
    );
  }

  function buildColorFilter(id, prefixedId) {
    const channels = colorPresets[id];
    const transfers = channels
      .map((values, index) => {
        const channel = ["R", "G", "B"][index];
        return `          <feFunc${channel} type="table" tableValues="${values.join(" ")}"/>`;
      })
      .join("");
    return `
      <filter id="${escapeXml(prefixedId)}" x="-10%" y="-10%" width="120%" height="120%"
        filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse"
        color-interpolation-filters="sRGB">
        <feColorMatrix type="matrix" values=".33 .33 .33 0 0
          .33 .33 .33 0 0
          .33 .33 .33 0 0
          0 0 0 1 0" in="SourceGraphic" result="gray"/>
        <feComponentTransfer in="gray" result="tinted">
${transfers}
          <feFuncA type="table" tableValues="0 1"/>
        </feComponentTransfer>
        <feBlend in="tinted" in2="SourceGraphic" mode="normal"/>
      </filter>`;
  }

  function buildSpecialFilter(id, prefixedId) {
    const definitions = {
      turbulence: `
        <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2"
          result="turbulence_3" data-filterid="3"/>
        <feDisplacementMap in="SourceGraphic" in2="turbulence_3" scale="25"/>`,
      noise: `
        <feTurbulence baseFrequency="0.01 0.4" result="NOISE" numOctaves="2"/>
        <feDisplacementMap in="SourceGraphic" in2="NOISE" scale="20"
          xChannelSelector="R" yChannelSelector="R"/>`,
      posterize: `
        <feComponentTransfer>
          <feFuncR type="discrete" tableValues="0 .5 1"/>
        </feComponentTransfer>`,
      halftone: `
        <feTurbulence type="turbulence" baseFrequency="0.04" numOctaves="1"
          seed="8" result="screenDots"/>
        <feColorMatrix in="screenDots" type="saturate" values="0" result="monoDots"/>
        <feComponentTransfer in="monoDots" result="hardDots">
          <feFuncR type="discrete" tableValues="0 .55 1"/>
          <feFuncG type="discrete" tableValues="0 .55 1"/>
          <feFuncB type="discrete" tableValues="0 .55 1"/>
        </feComponentTransfer>
        <feBlend in="SourceGraphic" in2="hardDots" mode="multiply"/>`,
      "oil-paint": `
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2"
          seed="4" result="pigment"/>
        <feDisplacementMap in="SourceGraphic" in2="pigment" scale="18"
          xChannelSelector="R" yChannelSelector="G" result="paint"/>
        <feGaussianBlur in="paint" stdDeviation="0.35"/>`,
      "prism-glitch": `
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.24" numOctaves="1"
          seed="7" result="signal"/>
        <feDisplacementMap in="SourceGraphic" in2="signal" scale="8"
          xChannelSelector="R" yChannelSelector="G" result="shifted"/>
        <feColorMatrix in="shifted" type="matrix" values="1 0 0 0 0
          0 0 0 0 0
          0 0 0 0 0
          0 0 0 1 0" result="redChannel"/>
        <feOffset in="redChannel" dx="-3" result="redFringe"/>
        <feColorMatrix in="shifted" type="matrix" values="0 0 0 0 0
          0 0 0 0 0
          0 0 1 0 0
          0 0 0 1 0" result="blueChannel"/>
        <feOffset in="blueChannel" dx="3" result="blueFringe"/>
        <feMerge>
          <feMergeNode in="redFringe"/>
          <feMergeNode in="shifted"/>
          <feMergeNode in="blueFringe"/>
        </feMerge>`,
      "neon-glow": `
        <feColorMatrix in="SourceGraphic" type="saturate" values="1.8" result="vivid"/>
        <feGaussianBlur in="vivid" stdDeviation="6" result="softGlow"/>
        <feComponentTransfer in="softGlow" result="glow">
          <feFuncA type="table" tableValues="0 0.9"/>
        </feComponentTransfer>
        <feBlend in="SourceGraphic" in2="glow" mode="screen"/>`,
      drops: `
        <feTurbulence type="turbulence" baseFrequency="0.05 0.05" numOctaves="1"
          seed="3" stitchTiles="stitch" result="turbulence"/>
        <feComposite in="turbulence" in2="SourceGraphic" operator="in" result="composite"/>
        <feColorMatrix type="matrix" values="1 0 0 0 0
          0 1 0 0 0
          0 0 1 0 0
          0 0 0 25 -2" in="composite" result="colormatrix"/>
        <feComposite in="SourceGraphic" in2="colormatrix" operator="in" result="composite1"/>
        <feGaussianBlur stdDeviation="3 3" in="composite1" result="blur"/>
        <feSpecularLighting surfaceScale="2" specularConstant="1" specularExponent="20"
          lighting-color="#fffffd" in="blur" result="specularLighting">
          <feDistantLight azimuth="-90" elevation="150"/>
        </feSpecularLighting>
        <feSpecularLighting surfaceScale="2" specularConstant="1" specularExponent="20"
          lighting-color="#cae1fe" in="blur" result="specularLighting1">
          <feDistantLight azimuth="90" elevation="150"/>
        </feSpecularLighting>
        <feSpecularLighting surfaceScale="7" specularConstant="1" specularExponent="35"
          lighting-color="#fcfeff" in="blur" result="specularLighting2">
          <fePointLight x="150" y="50" z="300"/>
        </feSpecularLighting>
        <feComposite in="specularLighting" in2="composite1" operator="in" result="composite2"/>
        <feComposite in="specularLighting2" in2="composite1" operator="in" result="composite3"/>
        <feComposite in="specularLighting1" in2="composite1" operator="in" result="composite4"/>
        <feBlend in="composite4" in2="SourceGraphic" mode="multiply" result="blend"/>
        <feBlend in="composite2" in2="blend" result="blend1"/>
        <feBlend in="composite3" in2="blend1" result="blend2"/>`,
      grain: `
        <feTurbulence baseFrequency="0.60,0.90" result="colorNoise"/>
        <feColorMatrix in="colorNoise" type="matrix" values=".33 .33 .33 0 0
          .33 .33 .33 0 0
          .33 .33 .33 0 0
          0 0 0 1 0"/>
        <feComposite operator="in" in2="SourceGraphic" result="monoNoise"/>
        <feBlend in="SourceGraphic" in2="monoNoise" mode="multiply"/>`,
      fluffy: `
        <feTurbulence type="fractalNoise" baseFrequency="0.04" result="fluffyNoise"
          numOctaves="5"/>
        <feColorMatrix in="fluffyNoise" type="matrix" values=".33 .33 .33 0 0
          .33 .33 .33 0 0
          .33 .33 .33 0 0
          0 0 0 1 0"/>
        <feComposite operator="in" in2="SourceGraphic" result="monoFluffyNoise"/>
        <feBlend in="SourceGraphic" in2="monoFluffyNoise" mode="screen"/>`,
    };
    return `
      <filter id="${escapeXml(prefixedId)}" x="-20%" y="-20%" width="140%" height="140%"
        filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse"
        color-interpolation-filters="sRGB">
${definitions[id]}
      </filter>`;
  }

  function buildFilterMarkup(filter, prefix) {
    const id = `${prefix}${filter.id}`;
    if (filter.id === "none") return `<filter id="${escapeXml(id)}"/>`;
    if (colorPresets[filter.id]) return buildColorFilter(filter.id, id);
    return buildSpecialFilter(filter.id, id);
  }

  function buildSvgMarkup({ prefix = "dmf-", only = null } = {}) {
    const selectedIds = only ? new Set(only) : null;
    const filters = FILTERS.filter(
      (filter) => !selectedIds || selectedIds.has(filter.id),
    )
      .map((filter) => buildFilterMarkup(filter, prefix))
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" id="dmf-svgfilters" aria-hidden="true" width="0" height="0"><defs>${filters}</defs></svg>`;
  }

  global.DMF = Object.freeze({ ...global.DMF, FILTERS, buildSvgMarkup });
})(globalThis);
