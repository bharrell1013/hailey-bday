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
    characterId: 'bakugo', // Using same character temporarily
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
export const junimos = [
  { id: 'junimo1', position: { x: 350, y: 250 }, color: '#FF5733' },
  { id: 'junimo2', position: { x: 950, y: 500 }, color: '#33FF57' },
  { id: 'junimo3', position: { x: 1600, y: 700 }, color: '#3357FF' },
  { id: 'junimo4', position: { x: 1400, y: 1500 }, color: '#F3FF33' },
  { id: 'junimo5', position: { x: 500, y: 1800 }, color: '#FF33F3' }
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