// Game configuration data

// Booth data
export const booths = {
  booth3: { 
    id: 'booth3',
    name: "Memory Lane", 
    position: { x: 1500, y: 800 },
    characterId: 'megumi',
    miniGameType: 'MemoryGame', 
    rewardItemId: 'photoAlbum'
  },
  secretBooth: {
    id: 'secretBooth',
    name: "Whack a BF",
    position: { x: 1800, y: 1600 },
    characterId: 'levi',
    miniGameType: 'whackABF',
    rewardItemId: 'bfPlushie'
  },
  booth4: {
    id: 'booth4',
    name: "Rhythm Challenge",
    position: { x: 600, y: 1000 },
    characterId: 'bakugo',
    miniGameType: 'RythmGame',
    rewardItemId: 'musicNoteToken'
  },
  // Placeholder Booth 1 (derived from original booth1)
  placeholderBooth1: { 
    id: 'placeholderBooth1',
    name: "Sofie's Cat Defense",
    position: { x: 200, y: 150 }, // Original position of booth1
    characterId: 'sofie',
    miniGameType: 'TowerTycoonGame',
    rewardItemId: 'catTreat'
  },
  // Placeholder Booth 2 (derived from original booth2)
  placeholderBooth2: { 
    id: 'placeholderBooth2',
    name: "Mimikyu's Word Wonders", // Updated name
    position: { x: 400, y: 600 }, // Original position: { x: 800, y: 600 } - MOVED
    characterId: 'mimikyu', 
    miniGameType: 'strands', // Updated miniGameType
    rewardItemId: 'rareCandy' // Let's give a placeholder reward for now
  },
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
    finalSceneGreeting?: string[];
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
        "Oi! You finally showed up!",
        "This is MY rhythm booth - and it's gonna blow your mind!",
        "The beats are EXPLOSIVE and the timing's gotta be PERFECT!",
        "Think you can handle the intensity? HAH!",
        "Come on then! Show me what you've got, extras!"
      ],
      gameWin: [
        "WHAT?! That was... actually pretty damn good!",
        "Tch! Fine, take your stupid prize. You earned it, I guess."
      ],
      gameLoss: [
        "HAH! Too fast for you, wasn't it?!",
        "Don't look so pathetic! Try again if you've got the guts!"
      ],
      fortunes: [
        "Your future shows... EXPLOSIONS! Big ones!",
        "I predict you'll face a challenge soon. Don't you DARE back down!",
        "Someone is thinking about you... probably wondering how you're so WEAK!",
        "Your lucky color today is... ORANGE! Like EXPLOSIONS!",
        "I see... a lot of LOSING in your future! Unless you get stronger!",
        "The spirits say you need to STOP BEING SO DAMN WEAK!",
        "Your destiny involves... getting DESTROYED by someone amazing! That's me!",
        "I predict you'll meet someone EXPLOSIVE today... obviously that's ME!",
        "The future holds many battles for you. Try not to lose them ALL!",
        "Someone incredible will change your life... and that someone is OBVIOUSLY ME!"
      ],
      finalSceneGreeting: [
        "Oi! So you actually made it here.",
        "I saw you at my booth - not completely terrible, I guess.",
        "Getting everyone together like this... tch, whatever.",
        "This whole thing is... fine. I suppose.",
        "Don't think this means anything special, got it?!"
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
        "You're here for the memory game?",
        "It's about remembering patterns. Nothing too complicated.",
        "The images seem to be of things that are important to you.",
        "Pay attention. Don't rush it.",
        "...Let's see how you do."
      ],
      gameWin: [
        "Hmm. Not bad.",
        "Here. You did well enough."
      ],
      gameLoss: [
        "That's what happens when you don't focus.",
        "Try again. And actually pay attention this time."
      ],
      fortunes: [
        "Your future is... clouded. But that's not necessarily bad.",
        "I see someone important in your path ahead.",
        "A difficult choice awaits you. Trust your instincts.",
        "Your memory will serve you well in the coming days.",
        "Something you've forgotten will become important again.",
        "The shadows reveal... a pleasant surprise coming your way.",
        "Your patience will be tested, but rewarded.",
        "I sense a strong bond forming in your near future.",
        "A moment of clarity will come when you least expect it.",
        "The spirits suggest you pay attention to small details."
      ],
      finalSceneGreeting: [
        "So you made it here too.",
        "I saw you at my booth earlier. You did... adequately.",
        "This gathering... it's not terrible.",
        "Everyone seems... satisfied with this arrangement."
      ]
    }
  },
  levi: {
    id: 'levi',
    name: 'Levi Ackerman',
    spriteFile: 'char3.png',
    portraitFile: 'char3.png',
    dialogues: {
      greeting: [
        "Tch. You found this place.",
        "It's a whack-a-mole game. Except it's boyfriends.",
        "Hit the targets when they pop up. Don't miss.",
        "Keep it clean and precise. No sloppy movements.",
        "Get on with it already."
      ],
      gameWin: [
        "Hmph. Better than I expected.",
        "Take it. You didn't completely embarrass yourself."
      ],
      gameLoss: [
        "Pathetic. Your timing is all wrong.",
        "Again. And this time, don't be so damn sloppy."
      ],
      fortunes: [
        "Your future is... clean.",
        "I see a lot of cleaning in your future. Good.",
        "The tea leaves say you need to organize your life better.",
        "Your destiny involves... less mess and more discipline.",
        "I predict you'll learn the value of precision soon.",
        "The spirits suggest you clean up your act. Literally.",
        "Your future holds... someone who will teach you proper standards.",
        "I see order coming to your chaotic existence.",
        "The cards reveal you'll meet someone with impeccable standards.",
        "Your path leads to... a much cleaner way of living."
      ],
      finalSceneGreeting: [
        "Tch. You're here too.",
        "I saw you at my booth. Wasn't completely awful.",
        "This whole gathering thing... it's organized, I'll give you that.",
        "Everyone's here and it's... clean enough.",
        "Fine. You did decent work today."
      ]
    }
  },
  mimikyu: {
    id: 'mimikyu',
    name: 'Mimikyu',
    spriteFile: 'char4.png',
    portraitFile: 'char4.png',
    dialogues: {
      greeting: [
        "...Oh... hi...",
        "Welcome to... my little... word place...",
        "...I try to make... word puzzles... it's fun...",
        "...Maybe you can... find all the words...?",
        "...Be gentle... with the letters..."
      ],
      gameWin: [
        "...! You... you found them all!",
        "...That was... amazing! You're... so smart...!",
        "...Thank you... for playing with me...",
        "...Here... a little... something... for you..."
      ],
      gameLoss: [
        "...Oh... that's okay...",
        "...Some words are... tricky... even for me...",
        "...Want to... try again...? I don't mind..."
      ],
      fortunes: [
        "...your... future... is... hidden...",
        "...I see... happiness... coming...",
        "...someone... cares about you... deeply...",
        "...your kindness... will be... rewarded...",
        "...a surprise... awaits you... soon...",
        "...the shadows... whisper... good things...",
        "...love... surrounds you... always...",
        "...your heart... is... beautiful...",
        "...friendship... will... bloom...",
        "...joy... is... in your... future..."
      ],
      finalSceneGreeting: [
        "...You... came...",
        "...everyone... is here... together...",
        "...this makes me... so happy...",
        "...thank you... for including me...",
        "...! <3"
      ]
    }
  },
  sofie: {
    id: 'sofie',
    name: 'Sofie',
    spriteFile: 'char5.png',
    portraitFile: 'char5.png',
    dialogues: {
      greeting: [
        "*purrs* Welcome to my territory, human!",
        "Meow! Those pesky mice keep trying to invade my space.",
        "You'll help me defend it, won't you? *hopeful meow*",
        "*stretches* Place towers to stop the mice waves!",
        "Let's show them who rules this place! *excited tail swish*"
      ],
      gameWin: [
        "*happy purr* Excellent hunting, human! You're almost as good as a cat!",
        "Meow meow! Those mice didn't stand a chance!",
        "*head bonks affectionately* Here's your reward - you've earned it!"
      ],
      gameLoss: [
        "*disappointed meow* Those sneaky mice got past us...",
        "*flicks tail* Don't worry, even the best cats miss their prey sometimes.",
        "*gentle purr* Try again? I believe you can catch them all!"
      ],
      fortunes: [
        "I see... many successful hunts in your future! *purrs*",
        "The whiskers never lie - good fortune is coming your way!",
        "*sniffs air* I sense... tuna in your near future!",
        "My cat senses tell me someone special thinks you're purr-fect!"
      ],
      finalSceneGreeting: [
        "*contented purr* You made it! I knew you had the heart of a true cat.",
        "*rubs against you* Meow! Thank you for playing with me!"
      ]
    }
  },
  // Placeholder for "Me" NPC for the final scene
  me_npc: {
    id: 'me_npc',
    name: 'Hailey', // CHANGE THIS TO YOUR NAME!
    spriteFile: 'char6.png', // Placeholder, you can change this
    portraitFile: 'char6.png', // Placeholder, you can change this
    dialogues: {
      greeting: ["Hey! You made it!"], // Initial greeting in town square
      finalDialogue: [
        "I love you so much, Hailey.",
        "You're the best thing that has ever happened to me.",
        "Every time I see you, my whole world lights up.",
        "I laugh harder with you than I ever have with anyone.",
        "You make me incredibly happy, and I'm so grateful to have you in my life.",
        "<3"
      ] // Triggered by interaction when conditions are met
    }
  },
  hellokitty: {
    id: 'hellokitty',
    name: 'Hello Kitty',
    spriteFile: 'hellokitty.png',
    portraitFile: 'hellokitty.png',
    dialogues: {
      greeting: [
        "Hello there! Welcome to the fair!",
        "It's so nice to see you here!",
        "I hope you're having a wonderful day filled with joy!",
        "Remember, you can never have too many friends!",
        "Let's make some happy memories together!"
      ],
      finalSceneGreeting: [
        "It's so lovely to celebrate with Hailey!",
        "What a wonderful party!"
      ]
    }
  },
  kuromi: {
    id: 'kuromi',
    name: 'Kuromi',
    spriteFile: 'kuromi.PNG',
    portraitFile: 'kuromi.PNG',
    dialogues: {
      greeting: [
        "Hmph. So you're here too.",
        "Don't get in my way, I'm looking for Baku!",
        "This fair is... tolerable, I guess. For a bunch of goody-two-shoes.",
        "If you see Hello Kitty, tell her I'm not interested in her cutesy stuff.",
        "Whatever. Just don't expect me to be all smiles and sunshine."
      ],
      finalSceneGreeting: [
        "Heh, this party isn't half bad.",
        "Even a punk like me can enjoy a good celebration sometimes."
      ]
    }
  },
  cinnamoroll: {
    id: 'cinnamoroll',
    name: 'Cinnamoroll',
    spriteFile: 'cinamaroll.png',
    portraitFile: 'cinamaroll.png',
    dialogues: {
      greeting: [
        "Hi hi! I'm Cinnamoroll! It's super nice to meet you!",
        "Whee! This fair is so much fun! Have you tried the sweets?",
        "I flew here on the breeze, hoping to make new friends!",
        "Do you want to float around with me for a bit?",
        "Let's have a day full of fluffy clouds and happy thoughts!"
      ],
      finalSceneGreeting: [
        "Yay! Hailey's party is the best!",
        "I'm so happy to be here with everyone!"
      ]
    }
  },
  toga: {
    id: 'toga',
    name: 'Himiko Toga',
    spriteFile: 'toga.PNG',
    portraitFile: 'toga.PNG',
    dialogues: {
      greeting: [
        "Hee hee! Look at all the happy people! So much good blood!",
        "I just love fairs, don't you? Everyone's so... vibrant!",
        "Are you having fun? You look like you'd be even cuter if you bled a little!",
        "Let's be friends! I want to know everything about you... especially what you look like when you're excited!",
        "Don't worry, I'll be gentle... maybe!"
      ],
      finalSceneGreeting: [
        "Aww, this party is so cute! Almost makes me not want to stab anyone.",
        "Hailey looks so happy! I love happy faces!"
      ]
    }
  },
  taylor: {
    id: 'taylor',
    name: 'Taylor Swift',
    spriteFile: 'taylor.PNG',
    portraitFile: 'taylor.PNG',
    dialogues: {
      greeting: [
        "Hey! Welcome to the fair! It's been a long time coming!",
        "Are you ready for it? This day is like a fairytale.",
        "I hope you're having an enchanted time meeting everyone.",
        "Just shake it off if anything feels overwhelming, and enjoy the moment!",
        "Sparks are definitely flying at this celebration!"
      ],
      finalSceneGreeting: [
        "This party is better than my wildest dreams!",
        "So glad I could be here to celebrate with Hailey and all of you!"
      ]
    }
  }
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
  },
  bfPlushie: { 
    itemId: 'bfPlushie', 
    name: "Cuddly BF Plushie", 
    icon: 'bf_plushie_icon.png',
    description: "A surprisingly cuddly plushie won from a game of Whack a BF!"
  },
  catTreat: {
    itemId: 'catTreat',
    name: "Sofie's Special Fish Treat",
    icon: 'fish_treat_icon.png',
    description: "A premium fish treat earned by helping Sofie defend against the mice invasion!"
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

export const TREE_SPRITESHEET_SRC = `${process.env.PUBLIC_URL}/assets/trees.png`;
export const TREE_SPRITE_BASE_HEIGHT = 200; // All tree sprites are 200px tall
export const TREE_SPRITE_BASE_WIDTH = 100; // All tree sprites are 100px wide

// Flower Data
export interface Flower {
  id: string;
  position: { x: number; y: number };
  spriteSheet: {
    src: string;
    x: number;
    y: number;
    width: number; // Original sprite segment width
    height: number; // Original sprite segment height
  };
  width: number; // Rendered width
  height: number; // Rendered height
}

export const FLOWER_SPRITESHEET_SRC = `${process.env.PUBLIC_URL}/assets/flowers.png`;

// Define the original, larger dimensions of a single flower graphic on the spritesheet
// These values should match what they were when flower rendering worked correctly.
// You might need to adjust these if your spritesheet has different dimensions per flower.
const ORIGINAL_FLOWER_SPRITE_WIDTH = 200; // Example: Original width of a flower graphic
const ORIGINAL_FLOWER_SPRITE_HEIGHT = 280; // Example: Original height of a flower graphic

// Define the different flower sprites within the spritesheet based on their original segment properties
// Each object defines the x, y (top-left of the large segment) and width, height (of the large segment)
export const FLOWER_SPRITE_DEFINITIONS = [
  // These are examples; you need to replace them with the actual coordinates and large dimensions
  // of your flower sprites from your flowers.png file, similar to how flowerSpritePositions was structured.
  { name: 'Red Tulip', x: 75, y: 60, width: ORIGINAL_FLOWER_SPRITE_WIDTH, height: ORIGINAL_FLOWER_SPRITE_HEIGHT },
  { name: 'Yellow Daisy', x: 75 + ORIGINAL_FLOWER_SPRITE_WIDTH + 100, y: 60, width: ORIGINAL_FLOWER_SPRITE_WIDTH, height: ORIGINAL_FLOWER_SPRITE_HEIGHT }, // Assuming 100px horizontal gap
  { name: 'Bluebell', x: 75 + 2 * (ORIGINAL_FLOWER_SPRITE_WIDTH + 100), y: 60, width: ORIGINAL_FLOWER_SPRITE_WIDTH, height: ORIGINAL_FLOWER_SPRITE_HEIGHT },
  // Add more flower definitions from your spritesheet, including those on different rows if applicable
  // Example for a second row (adjust Y offset based on your spritesheet layout):
  // { name: 'Pink Rose', x: 75, y: 60 + ORIGINAL_FLOWER_SPRITE_HEIGHT + 110, width: ORIGINAL_FLOWER_SPRITE_WIDTH, height: ORIGINAL_FLOWER_SPRITE_HEIGHT }, // Assuming 110px vertical gap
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
const createSpurToBooth = (id_prefix: string, boothPos: {x: number, y: number}, mainPathY: number, pathType: 'dirt' | 'gravel' | 'stone' = 'dirt'): PathSegment[] => {
  const boothEntranceX = boothPos.x + (70 - PATH_WIDTH) / 2; // Center path under booth
  const boothEntranceY = boothPos.y + 70; // Path bottom aligns with booth bottom
  return [
    // Vertical segment from mainPathY down to boothEntranceY
    { 
      id: `${id_prefix}_v_spur`,
      rect: { x: boothEntranceX, y: Math.min(mainPathY, boothEntranceY), width: PATH_WIDTH, height: Math.abs(mainPathY - boothEntranceY) + PATH_WIDTH },
      type: pathType
    }
  ];
};

// --- Town Square Coordinates (defined before pathSegments and decorationsData that use them) ---
const TOWN_SQUARE_X = 800; // Stays same
const TOWN_SQUARE_Y = 850; // UPDATED from 1800 to 850
const TOWN_SQUARE_WIDTH = 400;
const TOWN_SQUARE_HEIGHT = 300;
const TOWN_SQUARE_CENTER_X = TOWN_SQUARE_X + TOWN_SQUARE_WIDTH / 2;
const TOWN_SQUARE_CENTER_Y = TOWN_SQUARE_Y + TOWN_SQUARE_HEIGHT / 2; // Auto-updates to 850 + 150 = 1000

export const pathSegments: PathSegment[] = [
  // --- Main Arteries ---
  // Top-most East-West artery (connects PlaceholderBooth1)
  { id: 'path_ew_1', rect: { x: 150, y: 250, width: 1150, height: PATH_WIDTH }, type: 'dirt' },
  
  // Mid-East-West artery (will be north of new Town Square, connects PlaceholderBooth2, leads towards Booth3)
  { id: 'path_ew_2', rect: { x: 350, y: 700, width: 1200, height: PATH_WIDTH }, type: 'dirt' }, // Adjusted x and width
  
  // Bottom-most East-West artery (will be south of new Town Square, connects Booth4, leads towards SecretBooth)
  { id: 'path_ew_3', rect: { x: 350, y: 1200, width: 1500, height: PATH_WIDTH }, type: 'dirt' }, // Adjusted y and width
  
  // Left-most North-South artery
  { id: 'path_ns_1', rect: { x: 150, y: 250, width: PATH_WIDTH, height: 950 + PATH_WIDTH }, type: 'dirt' }, // Connects ew_1 to ew_3 height
  
  // Mid North-South artery (west of new Town Square)
  { id: 'path_ns_2', rect: { x: 750, y: 250, width: PATH_WIDTH, height: 950 + PATH_WIDTH }, type: 'dirt' }, // Connects ew_1 to ew_3, west of TS

  // Mid North-South artery (east of new Town Square)
  { id: 'path_ns_3', rect: { x: 1250, y: 250, width: PATH_WIDTH, height: 950 + PATH_WIDTH }, type: 'dirt' },// Connects ew_1 to ew_3, east of TS

  // --- Spurs to Booths ---
  // PlaceholderBooth1 (200,150) -> spur from path_ew_1 (y=250)
  ...createSpurToBooth('pb1', booths.placeholderBooth1.position, 250 + PATH_WIDTH/2),

  // PlaceholderBooth2 (MOVED to 400, 600) -> spur from path_ew_2 (y=700)
  ...createSpurToBooth('pb2', booths.placeholderBooth2.position, 700 - PATH_WIDTH/2),
  // Horizontal connector for pb2 to path_ew_2
  { id: 'pb2_h_connector', rect: { x: booths.placeholderBooth2.position.x + (70 - PATH_WIDTH)/2, y: 700 - PATH_WIDTH, width: (350 - (booths.placeholderBooth2.position.x + (70-PATH_WIDTH)/2)) + PATH_WIDTH , height: PATH_WIDTH}, type: 'dirt'},


  // Booth3 (Memory: 1500, 800) -> spur from path_ew_2 (y=700)
  ...createSpurToBooth('b3', booths.booth3.position, 700 + PATH_WIDTH/2), // Connects from below ew_2

  // Booth4 (Rhythm: 600, 1000) -> spur from path_ew_3 (y=1200)
  ...createSpurToBooth('b4', booths.booth4.position, 1200 - PATH_WIDTH/2), // Connects from above ew_3
  
  // SecretBooth (1800, 1600) -> spur from path_ew_3 (y=1200)
  ...createSpurToBooth('sb', booths.secretBooth.position, 1200 + PATH_WIDTH/2), // Connects from below ew_3

  // --- Town Square Paths ---
  // Main Paving
  { 
    id: 'ts_main_paving', 
    rect: { x: TOWN_SQUARE_X, y: TOWN_SQUARE_Y, width: TOWN_SQUARE_WIDTH, height: TOWN_SQUARE_HEIGHT }, 
    type: 'stone' 
  },
  // Path connecting top-center of Town Square upwards to path_ew_2 (y=700)
  {
    id: 'path_to_ts_north_spur',
    rect: { 
      x: TOWN_SQUARE_CENTER_X - PATH_WIDTH / 2, 
      y: 700 + PATH_WIDTH, // Start from below path_ew_2
      width: PATH_WIDTH, 
      height: TOWN_SQUARE_Y - (700 + PATH_WIDTH) // Connect up to TS top edge
    },
    type: 'stone'
  },
  // Path connecting bottom-center of Town Square downwards to path_ew_3 (y=1200)
  {
    id: 'path_to_ts_south_spur',
    rect: {
        x: TOWN_SQUARE_CENTER_X - PATH_WIDTH / 2,
        y: TOWN_SQUARE_Y + TOWN_SQUARE_HEIGHT, // Start from bottom edge of TS
        width: PATH_WIDTH,
        height: (1200 - PATH_WIDTH) - (TOWN_SQUARE_Y + TOWN_SQUARE_HEIGHT) // Connect down to path_ew_3
    },
    type: 'stone'
  },
  // Optional: East/West connectors from Town Square to ns_2 and ns_3
  // Connector West from TS to path_ns_2 (x=750)
  {
    id: 'path_ts_connector_west',
    rect: {
        x: 750 + PATH_WIDTH, // Start from right edge of ns_2
        y: TOWN_SQUARE_CENTER_Y - PATH_WIDTH / 2,
        width: TOWN_SQUARE_X - (750 + PATH_WIDTH), // Connect to left edge of TS
        height: PATH_WIDTH
    },
    type: 'stone'
  },
  // Connector East from TS to path_ns_3 (x=1250)
  {
    id: 'path_ts_connector_east',
    rect: {
        x: TOWN_SQUARE_X + TOWN_SQUARE_WIDTH, // Start from right edge of TS
        y: TOWN_SQUARE_CENTER_Y - PATH_WIDTH / 2,
        width: 1250 - (TOWN_SQUARE_X + TOWN_SQUARE_WIDTH), // Connect to left edge of ns_3
        height: PATH_WIDTH
    },
    type: 'stone'
  }
];

// Decoration Data (for small items like rocks, logs, etc., or booth specific decor)
export interface Decoration {
  id: string;
  position: { x: number; y: number };
  type: 'rock_small' | 'rock_large' | 'log' | 'fence_post' | 'flower_pot' | 'fountain_center'; // Added fountain_center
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
  // Town Square Fountain
  {
    id: 'ts_fountain',
    position: { 
      x: TOWN_SQUARE_CENTER_X - 50, // Fountain width 100, so offset by 50 for center
      y: TOWN_SQUARE_CENTER_Y - 50  // Fountain height 100, so offset by 50 for center (NOW 1000 - 50 = 950)
    },
    type: 'fountain_center', 
    width: 100,
    height: 100
  }
];

// export const flowers: Flower[] = []; // Remove static flowers array

// Path Data
// ... existing code ... 

// Add near other data exports
export const customStrandsWordLists: Record<string, string[]> = {
  FRUIT: [
    "APPLE", "PEAR", "GRAPE", "BERRY", "MANGO", 
    "KIWI", "FIG", "DATE", "PLUM", "GUAVA", 
    "LIME", "LEMON", "PEACH", "APRICOT", "CHERRY"
    // Add more words that can help fill a 5x5 grid (25 letters)
    // e.g., APPLE (5), PEAR (4), GRAPE (5), KIWI (4), FIG (3), PLUM (4) = 25
  ],
  // Add other themes here as needed, e.g.:
  // ANIMALS: ["LION", "TIGER", "BEAR", "WOLF", ...]
};

// ... existing code ... 