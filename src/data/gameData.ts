// Game configuration data

// Booth data
export const booths = {
  booth1: { 
    id: 'booth1',
    name: "Slingshot Shenanigans", 
    position: { x: 200, y: 150 },
    characterId: 'bakugo', 
    miniGameType: 'slingshot', 
    rewardItemId: 'jokeArrow'
  },
  booth2: { 
    id: 'booth2',
    name: "Fishing Fun", 
    position: { x: 800, y: 600 },
    characterId: 'bakugo', // Using same character temporarily
    miniGameType: 'fishing', 
    rewardItemId: 'fishPlush'
  },
  booth3: { 
    id: 'booth3',
    name: "Memory Lane", 
    position: { x: 1500, y: 800 },
    characterId: 'megumi',
    miniGameType: 'memory', 
    rewardItemId: 'photoAlbum'
  },
  fortuneTeller: { 
    id: 'fortuneTeller',
    name: "Fortune Teller", 
    position: { x: 1200, y: 400 },
    characterId: 'bakugo', // Using same character temporarily
    miniGameType: 'fortune', 
    rewardItemId: null
  },
  secretBooth: {
    id: 'secretBooth',
    name: "Secret Surprise",
    position: { x: 1800, y: 1600 },
    characterId: 'levi', // Using same character temporarily
    miniGameType: 'surprise',
    rewardItemId: 'specialGift'
  },
  starGazer: {
    id: 'starGazer',
    name: "Star Gazer",
    position: { x: 400, y: 1200 },
    characterId: 'bakugo', // Using same character temporarily
    miniGameType: 'stargazing',
    rewardItemId: 'stardropFragment'
  },
  booth4: {
    id: 'booth4',
    name: "Rhythm Challenge",
    position: { x: 600, y: 1000 },
    characterId: 'megumi',
    miniGameType: 'rythm',
    rewardItemId: 'musicNoteToken'
  }
};

// Character data
export interface Character {
  id: string;
  name: string;
  spriteFile: string;
  portraitFile: string;
  dialogues: {
    greeting?: string[];
    gameWin?: string[];
    gameLoss?: string[];
    fortunes?: string[];
    [key: string]: string[] | undefined;
  };
}

// Update the characters object with the new interface
export const characters: Record<string, Character> = {
  bakugo: {
    id: 'bakugo',
    name: 'Bakugo Katsuki',
    spriteFile: 'char1.png', // Just the filename, not the full path
    portraitFile: 'char1.png', // Just the filename, not the full path
    dialogues: {
      greeting: [
        "Hey, you! What are you looking at?",
        "Want to try the game? I bet you CAN'T beat me!"
      ],
      gameWin: [
        "Tch! You just got lucky. Here's your prize.",
        "Don't get cocky about it!"
      ],
      gameLoss: [
        "HA! Just as I expected! You're not at my level yet.",
        "Try again if you dare!"
      ],
      fortunes: [
        "Your future shows... EXPLOSIONS! Big ones!",
        "I predict you'll face a challenge soon. Don't you DARE back down!",
        "Someone is thinking about you... probably wondering how you're so WEAK!",
        "Your lucky color today is... ORANGE! Like EXPLOSIONS!"
      ]
    }
  },
  megumi: {
    id: 'megumi',
    name: 'Megumi Fushiguro',
    spriteFile: 'char2.png',
    portraitFile: 'char2.png',
    dialogues: {
      greeting: [
        "Need something?"
      ],
      gameWin: [
        "Hmph. Take it.",
        "You did alright."
      ],
      gameLoss: [
        "As expected.",
        "Try harder next time."
      ],
      fortunes: [] // Placeholder for fortunes if needed
    }
  },
  levi: {
    id: 'levi',
    name: 'Levi Ackerman',
    spriteFile: 'char3.png',
    portraitFile: 'char3.png',
    dialogues: {
      greeting: ["Oi, brat. What do you want?"],
      gameWin: ["Tch. Don't get it twisted."],
      gameLoss: ["Clean this mess up."],
      fortunes: ["Your future is... clean."]
    }
  },
  // You can add more characters following the same structure
  /*
  character2: {
    id: 'character2',
    name: 'Another Character',
    spriteFile: 'char2.png',
    portraitFile: 'char2.png',
    dialogues: {
      greeting: ["Hello there!", "Welcome to my booth!"],
      gameWin: ["Congratulations! Here's your prize."],
      gameLoss: ["Better luck next time!"]
    }
  },
  */
};

// Item data
export const items = {
  jokeArrow: { 
    itemId: 'jokeArrow', 
    name: "Explosion Arrow", 
    icon: 'arrow_icon.png', 
    description: "An arrow that explodes on impact. Bakugo's favorite!"
  },
  fishPlush: { 
    itemId: 'fishPlush', 
    name: "The One That Didn't Get Away", 
    icon: 'fish_icon.png', 
    description: "A plush reminder of your 'slightly exaggerated' fishing stories."
  },
  photoAlbum: { 
    itemId: 'photoAlbum', 
    name: "Memory Keeper", 
    icon: 'album_icon.png', 
    description: "Holds photos of special moments you've shared together."
  },
  musicNoteToken: {
    itemId: 'musicNoteToken',
    name: "Perfect Pitch Token",
    icon: 'music_icon.png',
    description: "A token earned by keeping perfect rhythm!"
  }
};

// Junimo data (hidden collectibles)
// export const junimos = [
//   { id: 'junimo1', position: { x: 350, y: 250 }, color: '#FF5733' },
//   { id: 'junimo2', position: { x: 950, y: 500 }, color: '#33FF57' },
//   { id: 'junimo3', position: { x: 1600, y: 700 }, color: '#3357FF' },
//   { id: 'junimo4', position: { x: 1400, y: 1500 }, color: '#F3FF33' },
//   { id: 'junimo5', position: { x: 500, y: 1800 }, color: '#FF33F3' }
// ];

export interface JunimoDefinition {
  id: string;
  image: string; // Added image field
  // Add other properties if Junimos have types, specific rewards, etc.
}

export const junimoDefinitions: JunimoDefinition[] = [
  { id: 'junimo1', image: '/assets/junimos/4777722-middle.png' },
  { id: 'junimo2', image: '/assets/junimos/Cheerful-Junimo-Harvest-Guardian-PNG.png' },
  { id: 'junimo3', image: '/assets/junimos/Joyful-Junimo-Festival-Character-PNG.png' },
  { id: 'junimo4', image: '/assets/junimos/Whimsical-Junimo-Fantasy-Character-PNG.png' },
  { id: 'junimo5', image: '/assets/junimos/Junimo-Character-Cute-Fantasy-Creature-PNG.png' }
];

// Fortune teller fortunes
export const fortunes = [
  "You will soon misplace your keys... again.",
  "A surprise pizza is in your near future.",
  "Your smile brightens someone's day every time they see it.",
  "An unexpected message will make you laugh this week.",
  "That thing you've been overthinking? It's going to work out just fine.",
  "Your next cooking attempt will be surprisingly successful.",
  "Someone is thinking about you right now with a smile on their face."
];

// --- New Environmental Data ---

// Tree Data
export interface Tree {
  id: string;
  position: { x: number; y: number };
  spriteSheet: {
    src: string; 
    x: number;   
    y: number;   
    width: number; 
    height: number;
  };
  width: number; // Should match spriteSheet.width for collision
  height: number; // Should match spriteSheet.height for collision
}

const TREE_SPRITESHEET_SRC = '/assets/trees.png';
const TREE_SPRITE_BASE_HEIGHT = 200; // All tree sprites are 200px tall
const TREE_SPRITE_BASE_WIDTH = 100; // All tree sprites are 100px wide

export const trees: Tree[] = [
  { id: 'tree1', position: { x: 50, y: 50 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 0, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree2', position: { x: 300, y: 400 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 100, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree3', position: { x: 900, y: 100 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 200, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree4', position: { x: 1300, y: 600 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 300, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree5', position: { x: 150, y: 1000 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 0, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree6', position: { x: 1700, y: 1300 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 100, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree7', position: { x: 1000, y: 1100 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 200, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree8', position: { x: 50, y: 1600 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 300, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree9', position: { x: 1850, y: 50 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 0, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
  { id: 'tree10', position: { x: 1850, y: 1850 }, 
    spriteSheet: { src: TREE_SPRITESHEET_SRC, x: 100, y: 0, width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT }, 
    width: TREE_SPRITE_BASE_WIDTH, height: TREE_SPRITE_BASE_HEIGHT },
];

// Flower Data
export interface Flower {
  id: string;
  position: { x: number; y: number };
  spriteSheet: {
    src: string;
    x: number;
    y: number;
    width: number;
    height: number;
  };
  width: number; // Should match spriteSheet.width for rendering
  height: number; // Should match spriteSheet.height for rendering
}

const FLOWER_SPRITESHEET_SRC = '/assets/flowers.png';
const FLOWER_SPRITE_WIDTH = 200;    // Width of one flower segment on the spritesheet
const FLOWER_SPRITE_HEIGHT = 280;   // Height of one flower segment on the spritesheet
const FLOWER_START_X = 75;          // Original X offset for the first flower's segment
const FLOWER_START_Y_ROW1 = 60;     // Original Y offset for the first flower's segment
const FLOWER_HORIZONTAL_GAP = 100;  // Original horizontal gap between start of segments
const FLOWER_VERTICAL_GAP_BETWEEN_ROWS = 110; // Original vertical gap between rows of segments

// Recalculate Y positions for rows 2 and 3 based on the above
const FLOWER_START_Y_ROW2 = FLOWER_START_Y_ROW1 + FLOWER_SPRITE_HEIGHT + FLOWER_VERTICAL_GAP_BETWEEN_ROWS; 
const FLOWER_START_Y_ROW3 = FLOWER_START_Y_ROW2 + FLOWER_SPRITE_HEIGHT + FLOWER_VERTICAL_GAP_BETWEEN_ROWS; 

const RENDERED_FLOWER_WIDTH = 48;   // Final desired display width
const RENDERED_FLOWER_HEIGHT = 48;  // Final desired display height

const flowerSpritePositions = [
  // Row 1
  { x: FLOWER_START_X, y: FLOWER_START_Y_ROW1 },
  { x: FLOWER_START_X + (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW1 },
  { x: FLOWER_START_X + 2 * (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW1 },
  { x: FLOWER_START_X + 3 * (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW1 },
  // Row 2
  { x: FLOWER_START_X, y: FLOWER_START_Y_ROW2 },
  { x: FLOWER_START_X + (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW2 },
  { x: FLOWER_START_X + 2 * (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW2 },
  { x: FLOWER_START_X + 3 * (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW2 },
  // Row 3
  { x: FLOWER_START_X, y: FLOWER_START_Y_ROW3 },
  { x: FLOWER_START_X + (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW3 },
  { x: FLOWER_START_X + 2 * (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW3 },
  { x: FLOWER_START_X + 3 * (FLOWER_SPRITE_WIDTH + FLOWER_HORIZONTAL_GAP), y: FLOWER_START_Y_ROW3 },
];

export const flowers: Flower[] = [
  { id: 'flower1', position: { x: 150, y: 120 }, spriteSheet: { ...flowerSpritePositions[0], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower2', position: { x: 160, y: 225 }, spriteSheet: { ...flowerSpritePositions[1], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower3', position: { x: 480, y: 280 }, spriteSheet: { ...flowerSpritePositions[2], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower4', position: { x: 520, y: 340 }, spriteSheet: { ...flowerSpritePositions[3], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower5', position: { x: 880, y: 130 }, spriteSheet: { ...flowerSpritePositions[4], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower6', position: { x: 1350, y: 520 }, spriteSheet: { ...flowerSpritePositions[5], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower7', position: { x: 230, y: 980 }, spriteSheet: { ...flowerSpritePositions[6], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower8', position: { x: 1720, y: 1380 }, spriteSheet: { ...flowerSpritePositions[7], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower9', position: { x: 980, y: 1220 }, spriteSheet: { ...flowerSpritePositions[8], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower10', position: { x: 160, y: 1680 }, spriteSheet: { ...flowerSpritePositions[9], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower11', position: { x: 700, y: 700}, spriteSheet: { ...flowerSpritePositions[10], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
  { id: 'flower12', position: { x: 1200, y: 900}, spriteSheet: { ...flowerSpritePositions[11], src: FLOWER_SPRITESHEET_SRC, width: FLOWER_SPRITE_WIDTH, height: FLOWER_SPRITE_HEIGHT }, width: RENDERED_FLOWER_WIDTH, height: RENDERED_FLOWER_HEIGHT },
];

// Path Segment Data
export interface PathSegment {
  id: string;
  // points?: Array<{ x: number; y: number }>; // Keeping for future use if complex paths are needed
  rect: { x: number, y: number, width: number, height: number }; // All paths will be rectangular for now
  type: 'dirt' | 'gravel' | 'stone';
}

const PATH_WIDTH = 50; // Define standard path width

// Helper function to create a path spur to a booth
// Booths are 70x70. Path ends below the booth, centered.
const createSpurToBooth = (id_prefix: string, boothPos: {x: number, y: number}, mainPathY: number): PathSegment[] => {
  const boothEntranceX = boothPos.x + (70 - PATH_WIDTH) / 2; // Center path under booth
  const boothEntranceY = boothPos.y + 70; // Path bottom aligns with booth bottom
  return [
    // Vertical segment from mainPathY down to boothEntranceY
    { 
      id: `${id_prefix}_v_spur`,
      rect: { x: boothEntranceX, y: Math.min(mainPathY, boothEntranceY), width: PATH_WIDTH, height: Math.abs(mainPathY - boothEntranceY) + PATH_WIDTH },
      type: 'dirt'
    }
  ];
};

export const pathSegments: PathSegment[] = [
  // --- Main Arteries ---
  // Top-most East-West artery (connects Booth1, FortuneTeller)
  { id: 'path_ew_1', rect: { x: 150, y: 250, width: 1150, height: PATH_WIDTH }, type: 'dirt' },
  // Mid-East-West artery (connects Booth2, Booth3)
  { id: 'path_ew_2', rect: { x: 750, y: 700, width: 850, height: PATH_WIDTH }, type: 'dirt' },
  // Bottom-most East-West artery (connects StarGazer, Booth4)
  { id: 'path_ew_3', rect: { x: 350, y: 1150, width: 350, height: PATH_WIDTH }, type: 'dirt' },
  
  // Left-most North-South artery
  { id: 'path_ns_1', rect: { x: 150, y: 250, width: PATH_WIDTH, height: 900 + PATH_WIDTH }, type: 'dirt' }, // Connects ew_1 to ew_3 height
  // Mid North-South artery (left of center)
  { id: 'path_ns_2', rect: { x: 750, y: 250, width: PATH_WIDTH, height: 450 + PATH_WIDTH }, type: 'dirt' }, // Connects ew_1 to ew_2 height
  // Mid North-South artery (right of center)
  { id: 'path_ns_3', rect: { x: 1250, y: 250, width: PATH_WIDTH, height: 450 + PATH_WIDTH }, type: 'dirt' },// Connects ew_1 to ew_2 height

  // --- Spurs to Booths (coordinates are for booth top-left) ---
  // Booth1 (Slingshot: 200, 150) -> spur from path_ew_1 (y=250)
  ...createSpurToBooth('b1', {x: 200, y: 150}, 250 + PATH_WIDTH/2),
  // FortuneTeller (1200, 400) -> spur from path_ew_1 (y=250) or ns_3 (x=1250)
  { id: 'ft_h_spur', rect: { x: booths.fortuneTeller.position.x + (70 - PATH_WIDTH)/2 - (1250 - (booths.fortuneTeller.position.x + (70-PATH_WIDTH)/2)) , y: booths.fortuneTeller.position.y + 70, width: (1250 - (booths.fortuneTeller.position.x + (70-PATH_WIDTH)/2)) + PATH_WIDTH, height: PATH_WIDTH }, type: 'dirt' }, // Horizontal from booth to ns_3
  { id: 'ft_v_spur', rect: { x: booths.fortuneTeller.position.x + (70-PATH_WIDTH)/2, y: 250, width: PATH_WIDTH, height: booths.fortuneTeller.position.y + 70 - 250 }, type: 'dirt'}, // Vertical from ew_1

  // Booth2 (Fishing: 800, 600) -> spur from path_ew_2 (y=700)
  ...createSpurToBooth('b2', {x: 800, y: 600}, 700 - PATH_WIDTH/2),

  // Booth3 (Memory: 1500, 800) -> spur from path_ew_2 (y=700) needs extension or new artery
  { id: 'path_ew_2_ext_b3', rect: { x: 1250, y: 700, width: 300 + (70-PATH_WIDTH)/2, height: PATH_WIDTH }, type: 'dirt' }, // Extend ew_2 to booth3 area
  ...createSpurToBooth('b3', {x: 1500, y: 800}, 700 - PATH_WIDTH/2),

  // Booth4 (Rhythm: 600, 1000) -> spur from path_ew_3 (y=1150)
  ...createSpurToBooth('b4', {x: 600, y: 1000}, 1150 - PATH_WIDTH/2),

  // StarGazer (400, 1200) -> spur from path_ew_3 (y=1150)
  ...createSpurToBooth('sg', {x: 400, y: 1200}, 1150 - PATH_WIDTH/2),
  
  // SecretBooth (1800, 1600) - needs a long extension
  { id: 'path_ns_3_ext_sb', rect: { x: 1250, y: 700, width: PATH_WIDTH, height: 950 + PATH_WIDTH }, type: 'dirt' }, // Extend ns_3 down
  { id: 'path_ew_4_sb', rect: { x: 1250, y: 1650, width: 550 + (70-PATH_WIDTH)/2, height: PATH_WIDTH }, type: 'dirt' }, // Horizontal path to SB
  ...createSpurToBooth('sb', {x: 1800, y: 1600}, 1650 - PATH_WIDTH/2),
];

// Decoration Data (for small items like rocks, logs, etc., or booth specific decor)
export interface Decoration {
  id: string;
  position: { x: number; y: number };
  type: 'rock_small' | 'rock_large' | 'log' | 'fence_post' | 'flower_pot';
  width: number;
  height: number;
  // sprite?: string; // Optional: if using image sprites
}

export const decorationsData: Decoration[] = [
  { id: 'decor1', position: { x: 190, y: 130 }, type: 'flower_pot', width: 20, height: 20 }, // Near booth1
  { id: 'decor2', position: { x: 260, y: 130 }, type: 'flower_pot', width: 20, height: 20 }, // Near booth1
  { id: 'decor3', position: { x: 790, y: 580 }, type: 'rock_small', width: 25, height: 15 }, // Near booth2
  { id: 'decor4', position: { x: 850, y: 650 }, type: 'log', width: 40, height: 15 },       // Near booth2
  { id: 'decor5', position: { x: 1480, y: 780 }, type: 'fence_post', width: 10, height: 30 },// Near booth3
  { id: 'decor6', position: { x: 1570, y: 780 }, type: 'fence_post', width: 10, height: 30 },// Near booth3
]; 