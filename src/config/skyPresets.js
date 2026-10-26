/**
 * Sky & Atmosphere Presets for Jungle Runner 3D
 * Configured for Three.js Sky shader (three/addons/objects/Sky.js)
 * Includes harmonious lighting, fog, and multi-layer cloud color palettes.
 */

export const SKY_PRESETS = {
  TROPICAL_MIDDAY: {
    id: 'TROPICAL_MIDDAY',
    title: 'Tropical Azure Day',
    description: 'Crisp bright blue tropical sky with rich emerald jungle lighting and radiant white clouds',
    isNight: false,
    sky: {
      turbidity: 2.0,
      rayleigh: 1.2,
      mieCoefficient: 0.002,
      mieDirectionalG: 0.7,
      elevation: 42.0,
      azimuth: 65.0
    },
    lighting: {
      sunColor: 0xfffae8,
      sunIntensity: 3.2,
      ambientColor: 0x224836,
      ambientIntensity: 2.2,
      hemiSkyColor: 0x38bdf8,
      hemiGroundColor: 0x143422,
      hemiIntensity: 1.8,
      exposure: 0.62
    },
    fog: {
      color: 0x264d42,
      density: 0.0085
    },
    clouds: {
      puffColor: 0xffffff,           // Pure bright white
      puffEmissive: 0xffffff,        // Emissive self-illumination (internal light scattering)
      puffEmissiveIntensity: 0.45,   // Keeps clouds radiantly white even on shaded undersides
      puffOpacity: 0.98,
      wispyColor: 0xffffff,          // Pure white wispy ceiling
      wispyOpacity: 0.55
    }
  },

  NIGHT_MODE: {
    id: 'NIGHT_MODE',
    title: 'Midnight Moonlit Night',
    description: 'Deep celestial midnight sky with silvery moonlight, glowing side lampposts, and nocturnal mist',
    isNight: true,
    sky: {
      turbidity: 1.0,
      rayleigh: 0.22,
      mieCoefficient: 0.005,
      mieDirectionalG: 0.8,
      elevation: 0.0,
      azimuth: 115.0
    },
    lighting: {
      sunColor: 0xdbeafe,           // Silvery moonlight
      sunIntensity: 3.0,            // Stronger direct moon illumination
      ambientColor: 0x44607e,       // Clear night ambient tone with real luminance
      ambientIntensity: 2.8,        // High ambient so characters and obstacles are clearly visible
      hemiSkyColor: 0x769bbd,       // Soft midnight blue sky canopy undertone
      hemiGroundColor: 0x22384c,    // Deep jungle undergrowth tone
      hemiIntensity: 2.4,
      exposure: 0.25                // Deep midnight exposure requested by user
    },
    fog: {
      color: 0x112338,              // Deep midnight horizon mist
      density: 0.0075
    },
    clouds: {
      puffColor: 0x475f78,          // Stylized night clouds
      puffEmissive: 0x22384e,       // Subtle dark rim
      puffEmissiveIntensity: 0.35,
      puffOpacity: 0.88,
      wispyColor: 0x334a62,
      wispyOpacity: 0.35
    }
  },

  GOLDEN_SUNSET: {
    id: 'GOLDEN_SUNSET',
    title: 'Mystic Golden Sunset',
    description: 'Warm amber and crimson glow with golden/peach sunset clouds',
    isNight: false,
    sky: {
      turbidity: 4.5,
      rayleigh: 3.2,
      mieCoefficient: 0.005,
      mieDirectionalG: 0.8,
      elevation: 9.5,
      azimuth: 75.0
    },
    lighting: {
      sunColor: 0xff9843,
      sunIntensity: 3.0,
      ambientColor: 0x3d2024,
      ambientIntensity: 1.9,
      hemiSkyColor: 0xfb923c,
      hemiGroundColor: 0x1a1116,
      hemiIntensity: 1.5,
      exposure: 0.58
    },
    fog: {
      color: 0x361d24,
      density: 0.0095
    },
    clouds: {
      puffColor: 0xffecd6,           // Soft peach/cream
      puffEmissive: 0xff9a55,        // Warm sunset golden glow
      puffEmissiveIntensity: 0.38,
      puffOpacity: 0.96,
      wispyColor: 0xfba04b,
      wispyOpacity: 0.55
    }
  },

  MISTY_DAWN: {
    id: 'MISTY_DAWN',
    title: 'Jungle Mist Sunrise',
    description: 'Soft pastel morning dawn with rising sun and glowing dawn clouds',
    isNight: false,
    sky: {
      turbidity: 4.0,
      rayleigh: 2.2,
      mieCoefficient: 0.006,
      mieDirectionalG: 0.78,
      elevation: 16.0,
      azimuth: 55.0
    },
    lighting: {
      sunColor: 0xffdfaa,
      sunIntensity: 2.8,
      ambientColor: 0x263d35,
      ambientIntensity: 2.0,
      hemiSkyColor: 0xfde68a,
      hemiGroundColor: 0x12261e,
      hemiIntensity: 1.5,
      exposure: 0.6
    },
    fog: {
      color: 0x283b35,
      density: 0.009
    },
    clouds: {
      puffColor: 0xfff5ea,           // Crisp morning cream-white
      puffEmissive: 0xffdfaa,        // Morning sunlight scattering
      puffEmissiveIntensity: 0.40,
      puffOpacity: 0.96,
      wispyColor: 0xfef3c7,
      wispyOpacity: 0.52
    }
  },

  DEEP_TWILIGHT: {
    id: 'DEEP_TWILIGHT',
    title: 'Ancient Ruins Twilight',
    description: 'Deep violet and indigo sky with moody evening clouds',
    isNight: false,
    sky: {
      turbidity: 5.5,
      rayleigh: 4.5,
      mieCoefficient: 0.008,
      mieDirectionalG: 0.85,
      elevation: 3.5,
      azimuth: 85.0
    },
    lighting: {
      sunColor: 0xf97316,
      sunIntensity: 2.0,
      ambientColor: 0x162234,
      ambientIntensity: 1.8,
      hemiSkyColor: 0x818cf8,
      hemiGroundColor: 0x0c1626,
      hemiIntensity: 1.4,
      exposure: 0.52
    },
    fog: {
      color: 0x0d182b,
      density: 0.0105
    },
    clouds: {
      puffColor: 0x64748b,           // Soft atmospheric slate-gray
      puffEmissive: 0x3730a3,        // Deep violet dusk ambient rim
      puffEmissiveIntensity: 0.28,
      puffOpacity: 0.92,
      wispyColor: 0x312e81,
      wispyOpacity: 0.42
    }
  },

  BLOOD_ECLIPSE: {
    id: 'BLOOD_ECLIPSE',
    title: 'Cursed Blood Eclipse',
    description: 'Dramatic blood-red celestial eclipse with dark ash-red clouds',
    isNight: false,
    sky: {
      turbidity: 8.0,
      rayleigh: 5.2,
      mieCoefficient: 0.018,
      mieDirectionalG: 0.92,
      elevation: 7.0,
      azimuth: 80.0
    },
    lighting: {
      sunColor: 0xef4444,
      sunIntensity: 2.8,
      ambientColor: 0x36101a,
      ambientIntensity: 1.8,
      hemiSkyColor: 0xf87171,
      hemiGroundColor: 0x18060c,
      hemiIntensity: 1.4,
      exposure: 0.52
    },
    fog: {
      color: 0x240d14,
      density: 0.011
    },
    clouds: {
      puffColor: 0x5a1827,           // Dark ominous ash-red
      puffEmissive: 0x991b1b,        // Blood-red rim glow
      puffEmissiveIntensity: 0.35,
      puffOpacity: 0.95,
      wispyColor: 0x881337,
      wispyOpacity: 0.60
    }
  }
};

export const SKY_PRESET_KEYS = Object.keys(SKY_PRESETS);

/**
 * Returns a random sky preset key.
 */
export function getRandomSkyPresetKey() {
  const index = Math.floor(Math.random() * SKY_PRESET_KEYS.length);
  return SKY_PRESET_KEYS[index];
}

/**
 * Returns preset definition by key, or fallback to TROPICAL_MIDDAY.
 */
export function getSkyPreset(key) {
  if (key && SKY_PRESETS[key]) {
    return SKY_PRESETS[key];
  }
  return SKY_PRESETS.TROPICAL_MIDDAY;
}
