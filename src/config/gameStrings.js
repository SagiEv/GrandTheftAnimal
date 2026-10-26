/**
 * gameStrings.js
 * 
 * Centralized Game Text Configuration
 * Edit any text string here to instantly update the game across all screens.
 */

export const GAME_STRINGS = {
  // 1. Browser & Branding
  branding: {
    browserTitle: "Grand Theft Animal",
    titleMain: "Grand\\n Theft\nAnimal",
    titleSub: "RAMAT GAN SAFARI HEIST",
    targetTagline: "STEAL THE ANIMALS • EVADE NETA",
    targetObjective: "🎯 TARGET: STEAL ANIMALS FOR POKER <br>• DON'T LET NETA CATCH YOU"
  },

  // 2. Loading Screen (GTA IV Cinematic Mode)
  loading: {
    titleBadge: {
      sub: "GARDEN HEIGHTS EDITION",
      main: "grand\n theft\n animal",
      tag: "STEAL THE ANIMALS • EVADE NETA • BET ON POKER"
    },
    hints: {
      lanes: "Lanes",
      jump: "Jump",
      slide: "Slide"
    },
    progressSteps: {
      start: "Sneaking into Ramat Gan Safari enclosures...",
      phase1: (p) => `Scouting safari paths & avoiding Neta's patrol (${p}%)...`,
      phase2: (p) => `Preparing 3D getaway runner & animal transport (${p}%)...`,
      phase3: (p) => `Setting up underground poker tables & rivals (${p}%)...`,
      phase4: (p) => `Pre-warming 3D shaders, textures & safari environment (${p}%)...`,
      phase5: (p) => `Securing perimeter & safari getaway routes (${p}%)...`,
      completeManual: "Safari perimeter breached! Don't let Neta catch you.",
      completeAuto: "Perimeter breached! Infiltrating the safari..."
    },
    startButton: "START HEIST"
  },

  // 3. In-Game HUD & Buffs
  hud: {
    audioHint: "Click anywhere for sound",
    bossBadge: {
      label: "TARGET",
      name: "ESCAPING MONKEY"
    },
    stats: {
      coinsLabel: "CHIPS",
      distanceLabel: "DISTANCE",
      goldVaultLabel: "CHIP VAULT"
    },
    buffs: {
      flightTitle: "FLIGHT MODE",
      blasterTitle: "TRANQ BLASTER",
      blasterStatus: "TRANQUILIZING TARGET!",
      hitFeedback: "HIT! -15 HP"
    },
    touchControls: {
      left: "‹ SWIPE LEFT",
      jump: "▲ SWIPE UP TO JUMP",
      slide: "▼ SWIPE DOWN TO SLIDE",
      right: "SWIPE RIGHT ›"
    }
  },

  // 4. Lobby Screen
  lobby: {
    heroBlock: {
      sub: "RAMAT GAN SAFARI HEIST",
      titleHtml: "grand<br>theft<br>animal",
      get targetTag() {
        return GAME_STRINGS.branding.targetObjective;
      }
    },
    buttons: {
      playNow: "▶ PLAY NOW",
      levels: "🗺️ LEVELS",
      store: "POKER TABLE",
      pokerTable: "POKER TABLE"
    },
    characterBadge: {
      name: "GEORGE THE VET",
      stageRank: "STAGE 1: MONKEY ENCLOSURE"
    },
    speakerName: "ג'ורג' הוטרינר"
  },

  // 5. Expedition Stages / Levels Modal
  levelsModal: {
    header: {
      sub: "SAFARI ENCLOSURE MAP",
      title: "SELECT STAGE"
    },
    stages: [
      {
        id: 1,
        badge: "LEVEL 1",
        name: "MONKEY ENCLOSURE",
        stars: "★★★",
        description: "Steal the nimble monkey from the safari trees before Neta catches you.",
        buttonText: "START STAGE",
        isLocked: false
      },
      {
        id: 2,
        badge: "🔒 LEVEL 2",
        name: "KANGAROO SAVANNA",
        stars: "☆☆☆",
        description: "Corner the twin bouncing kangaroos for poker collateral without alerting Neta.",
        buttonText: "LOCKED",
        isLocked: true
      },
      {
        id: 3,
        badge: "🔒 LEVEL 3",
        name: "GORILLA HABITAT",
        stars: "☆☆☆",
        description: "Tranq the colossal silverback gorilla and wheel him out to the poker table.",
        buttonText: "LOCKED",
        isLocked: true
      }
    ]
  },

  // 6. Defeat / Game Over Screen
  gameOver: {
    topBarGold: "CHIP VAULT",
    sub: "HEIST BUSTED",
    titleHtml: "BUSTED<br>NETA CAUGHT YOU",
    defaultReason: "⚠️ You hit an obstacle and Neta caught you!",
    obstacleReasonPrefix: "⚠️ ",
    stats: {
      distance: "DISTANCE",
      coins: "CHIPS",
      monkeyHp: "TARGET HP"
    },
    buttons: {
      retry: "↻ TRY AGAIN",
      lobby: "🏛️ LOBBY"
    },
    badge: {
      name: "BUSTED INTRUDER",
      rank: "CAUGHT BY NETA IN RAMAT GAN"
    },
    speakerName: "הוטרינטור הראשי"
  },

  // 7. Victory Screen
  victory: {
    topBarGold: "CHIP VAULT",
    sub: "SAFARI HEIST SUCCESSFUL",
    titleHtml: "ANIMAL<br>CAPTURED!",
    statusTag: "🎯 Animal secured in the truck! Ready to bet on them in the poker table!",
    stats: {
      distance: "DISTANCE",
      coins: "CHIPS COLLECTED",
      targetStatus: "TARGET STATUS",
      capturedValue: "CAPTURED"
    },
    buttons: {
      playAgain: "▶ PLAY AGAIN",
      lobby: "🏛️ LOBBY"
    },
    badge: {
      name: "SAFARI VET CHAMPION",
      rank: "BEAST SECURED FOR POKER TABLE"
    },
    speakerName: "תגובתו של ג'ורג'"
  },

  // 8. Pause Menu Modal
  pause: {
    sub: "HEIST PAUSED",
    title: "GAME PAUSED",
    stats: {
      stage: "STAGE",
      distance: "DISTANCE",
      coins: "CHIPS"
    },
    buttons: {
      continue: "CONTINUE",
      retry: "RETRY",
      lobby: "LOBBY"
    },
    hint: "Press ESC anytime to resume the safari heist"
  },

  // 9. Interactive Tutorial & Field Guide
  tutorial: {
    header: {
      sub: "SAFARI HEIST GUIDE",
      title: "HOW TO PLAY & SURVIVE"
    },
    objective: {
      badge: "🎯 MISSION OBJECTIVE",
      placeholder: "[MISSION OBJECTIVE: Infiltrate the Safari in Ramat Gan, tranq and steal animals across the enclosures, and scoop up casino chips. Don't let Neta catch you—if you hit an obstacle, she will bust you! Bring your captured animals to the poker table to bet on them, expand your bankroll, and protect your name at the table!]"
    },
    tabs: {
      controls: "🏃 LIVE CONTROLS PRACTICE",
      abilities: "⚡ SPECIAL ABILITIES",
      obstacles: "⚠️ OBSTACLES & HAZARDS"
    },
    controlsGuide: {
      title: "HOW TO MOVE, JUMP & SLIDE",
      run: "Runs automatically forward along safari pathways and animal enclosures at high speed.",
      jump: "Vault over fallen paddock logs, barriers, and low hurdles. Reaches high floating chips.",
      slide: "Duck into a fast low slide under overhead safari security arches and barriers.",
      lanes: "Quickly dodge left or right to evade safari road blocks and heavy security monoliths."
    }
  },

  // 10. About & Tribute Modal
  aboutModal: {
    badge: "TRIBUTE & CREDITS • מחווה וזכויות יוצרים",
    title: "אודות המשחק | ABOUT",
    tributeText: "המשחק פותח כמחווה הומוריסטית ואוהבת לסדרת המופת הישראלית \"הפרלמנט\", ובפרט לדמותו האייקונית של ג'ורג' הווטרינר (בגילומו של אסי כהן) ועלילותיו בספארי רמת גן.",
    sketchBadge: "🎬 המערכון המקורי ב-MAKO",
    sketchTitle: "הפרלמנט: משחק הפוקר שהרס את הספארי",
    sketchUrl: "https://www.mako.co.il/mako-vod-keshet/parliament-s2/shorts/Video-946961d717d1841006.htm",
    sketchBtnText: "לצפייה במערכון ב-MAKO ↗",
    copyrightHeader: "⚖️ זכויות יוצרים והבהרה משפטית:",
    copyrightText: "כל הזכויות על הדמויות, התכנים, השמות והדיאלוגים מתוך הסדרה \"הפרלמנט\" שמורות ליוצרי הסדרה (אסי כהן, מאור כהן וצוות \"הפרלמנט\"), לשידורי קשת בע\"מ ול-mako. משחק זה נוצר כפרויקט מעריצים עצמאי ללא מטרות רווח (Non-Profit Fan Project) ומתוך הערכה רבה ליצירה המקורית.",
    creatorBadge: "👨‍💻 פיתוח ויצירה:",
    creatorText: "Created by Sagi Evroni",
    buttonLabel: "ABOUT",
    buttonTitle: "אודות המשחק ומחווה ל'הפרלמנט'"
  }
};


