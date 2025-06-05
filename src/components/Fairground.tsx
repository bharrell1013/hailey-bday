import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import Avatar from './Avatar';
import NPC from './NPC';
import DialogueBox from './DialogueBox';
import MemoryGame from './MemoryGame';
import RythmGame from './RythmGame';
import WhackABfGame from './WhackABfGame';
import StrandsGame from './MiniGames/StrandsGame/StrandsGame'; // Ensure StrandsGame is imported
import TowerTycoonGame from './TowerTycoonGame/TowerTycoonGame';
import ObjectiveTracker from './ObjectiveTracker'; // Import new tracker
import { useGame, Direction, Position, MiniGame } from '../contexts/GameContext';
import { 
  booths, 
  junimoDefinitions,
  characters, 
  pathSegments, 
  decorationsData as newDecorations,
  TREE_SPRITESHEET_SRC,
  TREE_SPRITE_BASE_WIDTH,
  TREE_SPRITE_BASE_HEIGHT,
  FLOWER_SPRITESHEET_SRC,
  FLOWER_SPRITE_DEFINITIONS
} from '../data/gameData';
import type { JunimoDefinition, Tree as TreeType, Flower as FlowerType } from '../data/gameData';

// --- Predefined Path Texture Variations (MOVED OUTSIDE COMPONENT) ---
// Static arrays, no need for useMemo at the top level
const dirtPathTextures = [
  // Variation 1: Standard
  `linear-gradient(45deg, #A0522D 25%, transparent 25%),
   linear-gradient(-45deg, #A0522D 25%, transparent 25%),
   linear-gradient(45deg, transparent 75%, #8B4513 75%),
   linear-gradient(-45deg, transparent 75%, #8B4513 75%)`,
  // Variation 2: Slightly lighter specks
  `linear-gradient(45deg, #B0623D 20%, transparent 20%),
   linear-gradient(-45deg, #B0623D 20%, transparent 20%),
   linear-gradient(45deg, transparent 80%, #9B5523 80%),
   linear-gradient(-45deg, transparent 80%, #9B5523 80%),
   linear-gradient(#A0522D 50%, #8B4513 50%)`, // Base
  // Variation 3: More dense, darker
  `linear-gradient(30deg, #8B4513 30%, transparent 30%),
   linear-gradient(-30deg, #8B4513 30%, transparent 30%),
   linear-gradient(60deg, transparent 60%, #7A3D0F 60%),
   linear-gradient(-60deg, transparent 60%, #7A3D0F 60%)`
];

const gravelPathTextures = [
  // Variation 1: Standard
  `linear-gradient(45deg, #BDBDBD 25%, transparent 25%),
   linear-gradient(-45deg, #BDBDBD 25%, transparent 25%),
   linear-gradient(45deg, transparent 75%, #A9A9A9 75%),
   linear-gradient(-45deg, transparent 75%, #A9A9A9 75%)`,
  // Variation 2: Finer grain
  `linear-gradient(0deg, #CFCFCF 15%, transparent 15%),
   linear-gradient(90deg, #B0B0B0 15%, transparent 15%),
   linear-gradient(45deg, #A9A9A9 30%, #BDBDBD 30%)`,
  // Variation 3: Contrasting specks
  `linear-gradient(45deg, #D3D3D3 20%, transparent 20%),
   linear-gradient(-45deg, #D3D3D3 20%, transparent 20%),
   linear-gradient(45deg, transparent 60%, #9A9A9A 60%),
   linear-gradient(-45deg, transparent 60%, #9A9A9A 60%)`
];

const stonePathTextures = [
  // Variation 1: Standard
  `linear-gradient(45deg, #808080 25%, transparent 25%),
   linear-gradient(-45deg, #808080 25%, transparent 25%),
   linear-gradient(45deg, transparent 75%, #696969 75%),
   linear-gradient(-45deg, transparent 75%, #696969 75%)`,
  // Variation 2: Cobblestone-like
  `radial-gradient(circle at 25% 25%, #8A8A8A 10%, transparent 12%),
   radial-gradient(circle at 75% 75%, #707070 10%, transparent 12%),
   linear-gradient(#808080, #696969)`,
  // Variation 3: Cracked stone
  `linear-gradient(10deg, #696969 48%, #808080 48%, #808080 52%, #696969 52%),
   linear-gradient(100deg, #696969 48%, #808080 48%, #808080 52%, #696969 52%)`
];
const pathTextureBackgroundSizes = [
  '6px 6px',
  '8px 8px, 8px 8px, 100% 100%', // For variation 2 gravel
  '6px 6px',
  '6px 6px',
  '4px 4px, 4px 4px, 100% 100%', // for variation 2 stone
  '8px 8px' // for variation 3 stone
];

type FairgroundProps = {
  // Props if needed
};

// --- Zoom Configuration ---
const ZOOM_FACTOR = 2;

// --- Constants for new dynamic elements ---
const NUM_TREES = 50; // Increased number of trees
const NUM_FLOWERS = 450; // Significantly increased number of flowers
const FLOWER_RENDER_WIDTH = 24; // Decreased flower size
const FLOWER_RENDER_HEIGHT = 24; // Decreased flower size
const TREE_WIDTH = TREE_SPRITE_BASE_WIDTH; 
const TREE_HEIGHT = TREE_SPRITE_BASE_HEIGHT;
// --- Constants for Tree Stump Hitbox ---
const TREE_STUMP_COLLISION_WIDTH = TREE_SPRITE_BASE_WIDTH * 0.5; 
const TREE_STUMP_COLLISION_HEIGHT = TREE_SPRITE_BASE_HEIGHT * 0.15; // Reduced from 0.20

const SAFE_SPAWN_POSITION = { x: 100, y: 320 }; // Define a safe spawn position

// Define Town Square boundaries and Me NPC ID at component scope
const TS_X = 800; // Matching TOWN_SQUARE_X from gameData.ts
const TS_Y = 850; // UPDATED from 1800, Matching TOWN_SQUARE_Y from gameData.ts
const TS_WIDTH = 400; // Matching TOWN_SQUARE_WIDTH from gameData.ts
const TS_HEIGHT = 300; // Matching TOWN_SQUARE_HEIGHT from gameData.ts
const ME_NPC_ID = 'me_npc'; // ID for your NPC

const STONE_PATH_TEXTURE_INDEX_START = 4; // Assuming the stone path textures start after dirt and gravel (2+2)

// --- NEW: Define IDs and count for roaming NPCs ---
const ROAMING_NPC_IDS = ['hellokitty', 'kuromi', 'cinnamoroll', 'toga', 'taylor']; // Corrected Cinnamoroll ID
const NUM_ROAMING_NPCS_TO_SPAWN = ROAMING_NPC_IDS.length; // Spawn all defined roaming NPCs

// --- Helper: checkCollision (defined at module scope) ---
const checkCollision = (rect1: { x: number, y: number, width: number, height: number }, rect2: { x: number, y: number, width: number, height: number }): boolean => {
  if (!rect1 || !rect2 || rect1.width === undefined || rect1.height === undefined || rect2.width === undefined || rect2.height === undefined) {
    // console.warn("Collision check with undefined rect or dimensions", { rect1, rect2 });
    return false;
  }
  return (
    rect1.x < rect2.x + rect2.width &&
    rect1.x + rect1.width > rect2.x &&
    rect1.y < rect2.y + rect2.height &&
    rect1.y + rect1.height > rect2.y
  );
};

// Type for objects that can block tree placement or general movement
interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  isPath?: boolean; // Optional: Mark if this obstacle is a path segment
  id?: string; // Optional: For debugging
}

const Fairground: React.FC<FairgroundProps> = () => {
  const {
    setPlayerPosition,
    worldSize,
    viewportSize, // Represents the actual container size on screen (e.g., 800x600)
    cameraPosition,
    setCameraPosition,
    junimosFound,
    addFoundJunimo,
    setDirection,
    setIsMoving,
    isMoving,
    playerPosition, // Needed for minimap/debug
    townSquareUnlocked, // Added from GameContext
    finalSceneActive, // Added from GameContext
    setFinalSceneActive, // Added from GameContext, will be used soon
    completeAllObjectives, // Added for dev button
    gameCompleted, // Added from GameContext
    resetGameForPlayAgain, // Added from GameContext
    boothStates,
    setActiveMiniGame // Destructure setActiveMiniGame
  } = useGame();
  
  const [currentGameBoothId, setCurrentGameBoothId] = useState<string | null>(null);
  const [junimoFeedback, setJunimoFeedback] = useState<{ id: string; image: string; name: string; position: Position } | null>(null); // Added state for Junimo collection feedback
  const [showTownSquarePrompt, setShowTownSquarePrompt] = useState(false); // For the prompt modal
  const [townSquarePromptShown, setTownSquarePromptShown] = useState(false); // To ensure prompt shows once

  const [isMemoryGameOpen, setIsMemoryGameOpen] = useState(false); // RESTORED
  const [isRythmGameOpen, setIsRythmGameOpen] = useState(false); // RESTORED
  const [isWhackABfGameOpen, setIsWhackABfGameOpen] = useState(false); // RESTORED
  const [isStrandsGameOpen, setIsStrandsGameOpen] = useState(false); // ADDED for StrandsGame

  // State for dynamically placed Junimos
  interface PlacedJunimo extends JunimoDefinition {
    position: Position;
    width: number;
    height: number;
  }
  const [placedJunimos, setPlacedJunimos] = useState<PlacedJunimo[]>([]);

  // State for dynamically placed Trees
  interface PlacedTree extends TreeType {
    // position, width, height, spriteSheet are already in TreeType
    animationDelay: string; // Added for stable animation
  }
  const [placedTrees, setPlacedTrees] = useState<PlacedTree[]>([]);

  // State for dynamically placed Flowers
  interface PlacedFlower extends FlowerType {
    // position, width, height, spriteSheet are already in FlowerType
    animationDelay: string; // Added for stable animation
  }
  const [placedFlowers, setPlacedFlowers] = useState<PlacedFlower[]>([]);

  // --- NEW: State for dynamically placed Roaming NPCs ---
  interface PlacedRoamingNPC {
    characterId: string;
    position: Position;
    width: number; // Should be NPC_WIDTH
    height: number; // Should be NPC_HEIGHT
  }
  const [placedRoamingNPCs, setPlacedRoamingNPCs] = useState<PlacedRoamingNPC[]>([]);

  const keysPressed = useRef<Set<string>>(new Set());
  const animationFrameId = useRef<number | null>(null);
  
  // --- Constants ---
  const MOVEMENT_SPEED = 4; // Increased from 5
  const SPRITE_FRAME_WIDTH = 16; // Match Avatar.tsx
  const SPRITE_FRAME_HEIGHT = 25; // Match Avatar.tsx
  const SCALE = 2; // Match Avatar.tsx
  const AVATAR_WIDTH = SPRITE_FRAME_WIDTH * SCALE; // Used for collision bounds
  const AVATAR_HEIGHT = SPRITE_FRAME_HEIGHT * SCALE; // Used for collision bounds

  // Define dimensions for other collidable objects
  const BOOTH_WIDTH = 60;
  const BOOTH_HEIGHT = 60;
  const NPC_WIDTH = 35;
  const NPC_HEIGHT = 64;
  const JUNIMO_WIDTH = 30;
  const JUNIMO_HEIGHT = 30;

  // Memoize collidableObjects at the component level
  const collidableObjects = useMemo(() => [
    // Booths
    ...Object.values(booths).map(booth => ({
      x: booth.position.x,
      y: booth.position.y,
      width: BOOTH_WIDTH,
      height: BOOTH_HEIGHT,
    })),
    // NPCs (position is relative to booth, adjust based on NPC.tsx logic)
    ...Object.values(booths).map(booth => ({
      x: booth.position.x + 7,
      y: booth.position.y - 80,
      width: NPC_WIDTH,
      height: NPC_HEIGHT,
    })),
    // Junimos (now from placedJunimos state, only active ones)
    ...placedJunimos
      .filter(junimo => !junimosFound.includes(junimo.id))
      .map(junimo => ({
        x: junimo.position.x,
        y: junimo.position.y,
        width: junimo.width, // Use defined width for collision
        height: junimo.height, // Use defined height for collision
      })),
    // Trees (now from placedTrees state - using stump hitbox)
    ...placedTrees.map(tree => ({
      x: tree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
      y: tree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10, // Moved hitbox up by 10px
      width: TREE_STUMP_COLLISION_WIDTH,
      height: TREE_STUMP_COLLISION_HEIGHT,
    })),
    // --- NEW: Add roaming NPCs to collidable objects ---
    ...placedRoamingNPCs.map(npc => ({
      x: npc.position.x,
      y: npc.position.y,
      width: npc.width,
      height: npc.height,
    })),
    // Flowers (now from placedFlowers state) - REMOVED FROM COLLIDABLE OBJECTS
    // ...placedFlowers.map(flower => ({
    //   x: flower.position.x,
    //   y: flower.position.y,
    //   width: FLOWER_RENDER_WIDTH, // Use render width for collision
    //   height: FLOWER_RENDER_HEIGHT, // Use render height for collision
    // })),
  ], [placedJunimos, junimosFound, placedTrees, placedRoamingNPCs]); // booths are static, REMOVED placedFlowers, added placedRoamingNPCs

  // Calculate the actual world area being displayed due to zoom
  const displayAreaWidth = viewportSize.width / ZOOM_FACTOR;
  const displayAreaHeight = viewportSize.height / ZOOM_FACTOR;

  // --- Camera Centering (Adjusted for Zoom) ---
  useEffect(() => {
    // Center based on the *displayed* world area dimensions
    const targetCameraX = playerPosition.x - displayAreaWidth / 2;
    const targetCameraY = playerPosition.y - displayAreaHeight / 2;
    
    // Clamp camera position so the displayArea stays within world bounds
    const clampedCameraX = Math.max(0, Math.min(worldSize.width - displayAreaWidth, targetCameraX));
    const clampedCameraY = Math.max(0, Math.min(worldSize.height - displayAreaHeight, targetCameraY));

    // Only update if camera actually moved significantly (optional micro-optimization)
    if (Math.abs(clampedCameraX - cameraPosition.x) > 0.1 || Math.abs(clampedCameraY - cameraPosition.y) > 0.1) {
      setCameraPosition({ x: clampedCameraX, y: clampedCameraY });
    }
  }, [playerPosition, setCameraPosition, worldSize, displayAreaWidth, displayAreaHeight, cameraPosition.x, cameraPosition.y]); // Added camera pos to deps for the check

  // --- Dynamic Element Placement Logic --- 

  // useEffect for Trees
  useEffect(() => {
    console.log("Placing trees...");
    const staticObstacles: Obstacle[] = [
      ...Object.values(booths).map(b => ({ ...b.position, width: BOOTH_WIDTH, height: BOOTH_HEIGHT, id: b.id })),
      // Ensure pathSegments are correctly transformed and filtered
      ...pathSegments.filter(p => p.rect).map(p => ({ ...p.rect, isPath: true, id: p.id })),
      ...newDecorations.map(d => ({ ...d.position, width: d.width, height: d.height, id: d.id }))
    ];

    const tempPlacedTrees: PlacedTree[] = [];
    const maxAttempts = NUM_TREES * 3;
    const treeVerticalOffsetFromPath = TREE_HEIGHT * 0.8;

    for (let i = 0; i < NUM_TREES; i++) {
      let placed = false;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        let potentialX = Math.random() * (worldSize.width - TREE_WIDTH);
        let potentialY = Math.random() * (worldSize.height - TREE_HEIGHT);
        
        const treeFullRect = { x: potentialX, y: potentialY, width: TREE_WIDTH, height: TREE_HEIGHT };

        // Check for path obstruction and adjust Y
        // No direct 'adjustedByPath' flag needed here, the Y is modified, and then standard collision checks apply.
        for (const obs of staticObstacles) {
          if (obs.isPath && obs.width && obs.height) { // obs is a PathSegment's rect
            const pathRect = { x: obs.x, y: obs.y, width: obs.width, height: obs.height };
            if (checkCollision(treeFullRect, pathRect)) {
              if ((potentialY + TREE_HEIGHT / 2) > (pathRect.y + pathRect.height / 2)) {
                const newPotentialY = pathRect.y + pathRect.height - (TREE_HEIGHT - treeVerticalOffsetFromPath);
                if (newPotentialY >= 0 && (newPotentialY + TREE_HEIGHT) <= worldSize.height) {
                  potentialY = newPotentialY;
                  treeFullRect.y = potentialY; // Update for subsequent checks in this attempt
                  // console.log(`Tree ${i} adjusted by path ${obs.id} to Y: ${potentialY}`);
                  break; 
                } else {
                  // console.log(`Tree ${i} adjustment by path ${obs.id} out of bounds. Attempt: ${attempt}`);
                }
              }
            }
          }
        }

        const treeStumpRect = {
          x: potentialX + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
          y: potentialY + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
          width: TREE_STUMP_COLLISION_WIDTH,
          height: TREE_STUMP_COLLISION_HEIGHT
        };
        const treeSpriteIndex = i % 4;
        const treeSpriteX = treeSpriteIndex * TREE_SPRITE_BASE_WIDTH;
        
        let collision = false;
        for (const obs of staticObstacles) {
          const obsRect = { x: obs.x, y: obs.y, width: obs.width, height: obs.height };
           // Important: Ensure obs.width and obs.height are valid before collision check
          if (typeof obs.width === 'number' && typeof obs.height === 'number') {
              if (checkCollision(treeStumpRect, obsRect)) {
                  collision = true;
                  // console.log(`Tree ${i} stump collision with static obstacle ${obs.id}. Attempt: ${attempt}`);
                  break;
              }
          }
        }

        if (!collision) {
          for (const placedTree of tempPlacedTrees) {
            const existingTreeFullRect = {
              x: placedTree.position.x,
              y: placedTree.position.y,
              width: placedTree.width,
              height: placedTree.height
            };
            if (checkCollision(treeFullRect, existingTreeFullRect)) { // Use the potentially Y-adjusted treeFullRect
              collision = true;
              // console.log(`Tree ${i} full collision with another placed tree ${placedTree.id}. Attempt: ${attempt}`);
              break;
            }
          }
        }

        if (!collision) {
          tempPlacedTrees.push({
            id: `tree-gen-${i}`,
            position: { x: potentialX, y: potentialY },
            spriteSheet: {
              src: TREE_SPRITESHEET_SRC,
              x: treeSpriteX,
              y: 0,
              width: TREE_SPRITE_BASE_WIDTH,
              height: TREE_SPRITE_BASE_HEIGHT,
            },
            width: TREE_WIDTH,
            height: TREE_HEIGHT,
            animationDelay: `${Math.random() * -2}s`,
          });
          placed = true;
          break;
        }
      }
      if (!placed) console.warn(`Could not place tree ${i}`);
    }
    setPlacedTrees(tempPlacedTrees);
    console.log(`Placed ${tempPlacedTrees.length} trees`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldSize.width, worldSize.height]); // Removed checkCollision, it's module scope now.

  // useEffect for Flowers
  useEffect(() => {
    console.log("Placing flowers...");
    const staticObstacles = [
      ...Object.values(booths).map(b => ({ ...b.position, width: BOOTH_WIDTH, height: BOOTH_HEIGHT })),
      ...pathSegments.map(p => ({ ...p.rect })),
      ...newDecorations.map(d => ({ ...d.position, width: d.width, height: d.height }))
    ];
    const tempPlacedFlowers: PlacedFlower[] = [];
    const maxAttempts = 150;

    // Need placedTrees to check collision against, ensure it runs after trees are placed or get it from state
    // For simplicity, this effect will run after the tree effect if worldSize hasn't changed.
    // If worldSize changes, both re-run, which is acceptable.

    for (let i = 0; i < NUM_FLOWERS; i++) {
      let placed = false;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const potentialX = Math.random() * (worldSize.width - FLOWER_RENDER_WIDTH);
        const potentialY = Math.random() * (worldSize.height - FLOWER_RENDER_HEIGHT);
        const flowerRect = { x: potentialX, y: potentialY, width: FLOWER_RENDER_WIDTH, height: FLOWER_RENDER_HEIGHT };
        if (FLOWER_SPRITE_DEFINITIONS.length === 0) {
          console.warn("FLOWER_SPRITE_DEFINITIONS is empty. Cannot place flowers.");
          break;
        }
        const flowerDef = FLOWER_SPRITE_DEFINITIONS[Math.floor(Math.random() * FLOWER_SPRITE_DEFINITIONS.length)];
        let collision = false;
        for (const obs of staticObstacles) {
          if (checkCollision(flowerRect, obs)) {
            collision = true;
            break;
          }
        }
        if (!collision) {
          for (const tree of placedTrees) { // Check against placedTrees state
            const treeStumpCollider = {
              x: tree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
              y: tree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
              width: TREE_STUMP_COLLISION_WIDTH,
              height: TREE_STUMP_COLLISION_HEIGHT
            };
            if (checkCollision(flowerRect, treeStumpCollider)) {
              collision = true;
              break;
            }
          }
        }
        if (!collision) {
          tempPlacedFlowers.push({
            id: `flower-gen-${i}`,
            position: { x: potentialX, y: potentialY },
            spriteSheet: {
              src: FLOWER_SPRITESHEET_SRC,
              x: flowerDef.x,
              y: flowerDef.y,
              width: flowerDef.width,
              height: flowerDef.height,
            },
            width: FLOWER_RENDER_WIDTH,
            height: FLOWER_RENDER_HEIGHT,
            animationDelay: `${Math.random() * -1.5}s`,
          });
          placed = true;
          break;
        }
      }
      if (!placed) console.warn(`Could not place flower ${i}`);
    }
    setPlacedFlowers(tempPlacedFlowers);
    console.log(`Placed ${tempPlacedFlowers.length} flowers`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldSize.width, worldSize.height, placedTrees]); // Depends on world size and placedTrees

  // useEffect for Junimos
  useEffect(() => {
    console.log("Placing Junimos...");
    const staticObstacles = [
      ...Object.values(booths).map(b => ({ ...b.position, width: BOOTH_WIDTH, height: BOOTH_HEIGHT })),
      ...pathSegments.map(p => ({ ...p.rect })),
      ...newDecorations.map(d => ({ ...d.position, width: d.width, height: d.height }))
    ];
    const tempPlacedJunimos: PlacedJunimo[] = [];
    const maxAttempts = 150;

    junimoDefinitions.forEach(junimoDef => {
      let placed = false;
      for (let i = 0; i < maxAttempts; i++) {
        const potentialX = Math.random() * (worldSize.width - JUNIMO_WIDTH);
        const potentialY = Math.random() * (worldSize.height - JUNIMO_HEIGHT);
        const junimoRect = { x: potentialX, y: potentialY, width: JUNIMO_WIDTH, height: JUNIMO_HEIGHT };
        let collision = false;
        for (const obs of staticObstacles) {
          if (checkCollision(junimoRect, obs)) {
            collision = true;
            break;
          }
        }
        if (!collision) {
          for (const tree of placedTrees) { // Check against placedTrees state
            const treeStumpCollider = {
              x: tree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
              y: tree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
              width: TREE_STUMP_COLLISION_WIDTH,
              height: TREE_STUMP_COLLISION_HEIGHT
            };
            if (checkCollision(junimoRect, treeStumpCollider)) {
              collision = true;
              break;
            }
          }
        }
        if (!collision) {
          for (const flower of placedFlowers) { // Check against placedFlowers state
            const flowerCollider = {
              x: flower.position.x,
              y: flower.position.y,
              width: FLOWER_RENDER_WIDTH,
              height: FLOWER_RENDER_HEIGHT
            };
            if (checkCollision(junimoRect, flowerCollider)) {
              collision = true;
              break;
            }
          }
        }
        if (!collision) {
          for (const placedJunimo of tempPlacedJunimos) {
            if (checkCollision(junimoRect, { x: placedJunimo.position.x, y: placedJunimo.position.y, width: placedJunimo.width, height: placedJunimo.height })) {
              collision = true;
              break;
            }
          }
        }
        if (!collision) {
          tempPlacedJunimos.push({
            ...junimoDef,
            position: { x: potentialX, y: potentialY },
            width: JUNIMO_WIDTH,
            height: JUNIMO_HEIGHT,
          });
          placed = true;
          break;
        }
      }
      if (!placed) console.warn(`Could not place junimo ${junimoDef.id}`);
    });
    setPlacedJunimos(tempPlacedJunimos);
    console.log(`Placed ${tempPlacedJunimos.length} Junimos`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldSize.width, worldSize.height, placedTrees, placedFlowers]); // Depends on world size, trees, and flowers
  
  // --- NEW: useEffect for Roaming NPCs (Restored) ---
  useEffect(() => {
    console.log("Placing roaming NPCs...");
    const staticObstacles: Obstacle[] = [
      ...Object.values(booths).map(b => ({ ...b.position, width: BOOTH_WIDTH, height: BOOTH_HEIGHT, id: `booth-${b.id}` })),
      ...pathSegments.filter(p => p.rect).map(p => ({ ...p.rect, isPath: true, id: `path-${p.id}` })),
      ...newDecorations.map(d => ({ ...d.position, width: d.width, height: d.height, id: `decor-${d.id}` }))
    ];

    const tempPlacedRoamingNPCs: PlacedRoamingNPC[] = [];
    const maxAttemptsPerNpc = 50; 

    const shuffledRoamingNpcIds = [...ROAMING_NPC_IDS].sort(() => 0.5 - Math.random());
    const npcIdsToSpawn = shuffledRoamingNpcIds.slice(0, NUM_ROAMING_NPCS_TO_SPAWN);

    npcIdsToSpawn.forEach(npcId => {
      let placed = false;
      for (let attempt = 0; attempt < maxAttemptsPerNpc; attempt++) {
        const potentialX = Math.random() * (worldSize.width - NPC_WIDTH);
        const potentialY = Math.random() * (worldSize.height - NPC_HEIGHT);
        const npcRect = { x: potentialX, y: potentialY, width: NPC_WIDTH, height: NPC_HEIGHT };

        let collision = false;
        // Check collision with static obstacles (booths, paths, decorations)
        for (const obs of staticObstacles) {
          if (checkCollision(npcRect, obs)) {
            collision = true; break;
          }
        }
        if (collision) continue;

        // Check collision with placed trees (stumps)
        for (const tree of placedTrees) {
          const treeStumpCollider = {
            x: tree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
            y: tree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
            width: TREE_STUMP_COLLISION_WIDTH,
            height: TREE_STUMP_COLLISION_HEIGHT
          };
          if (checkCollision(npcRect, treeStumpCollider)) {
            collision = true; break;
          }
        }
        if (collision) continue;

        // Check collision with placed Junimos (uncollected)
        for (const junimo of placedJunimos) {
            if (!junimosFound.includes(junimo.id)) {
                const junimoCollider = { x: junimo.position.x, y: junimo.position.y, width: junimo.width, height: junimo.height };
                if (checkCollision(npcRect, junimoCollider)) {
                    collision = true; break;
                }
            }
        }
        if (collision) continue;

        // Check collision with other already placed roaming NPCs in this batch
        for (const pNpc of tempPlacedRoamingNPCs) {
          if (checkCollision(npcRect, { x: pNpc.position.x, y: pNpc.position.y, width: pNpc.width, height: pNpc.height })) {
            collision = true; break;
          }
        }
        if (collision) continue;
        
        // Check collision with fixed booth NPCs (if not in final scene)
        if (!finalSceneActive) {
            for (const booth of Object.values(booths)) {
                const fixedNpcRect = { x: booth.position.x + 7, y: booth.position.y - 80, width: NPC_WIDTH, height: NPC_HEIGHT }; 
                if (checkCollision(npcRect, fixedNpcRect)) {
                    collision = true; break;
                }
            }
        }
        if (collision) continue;

        if (!collision) {
          tempPlacedRoamingNPCs.push({
            characterId: npcId,
            position: { x: potentialX, y: potentialY },
            width: NPC_WIDTH, 
            height: NPC_HEIGHT,
          });
          placed = true;
          break; 
        }
      }
      if (!placed) console.warn(`Could not place roaming NPC ${npcId} after ${maxAttemptsPerNpc} attempts.`);
    });

    setPlacedRoamingNPCs(tempPlacedRoamingNPCs);
    console.log(`Placed ${tempPlacedRoamingNPCs.length} roaming NPCs out of ${npcIdsToSpawn.length} desired.`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldSize.width, worldSize.height, placedTrees, placedJunimos, finalSceneActive]);

  // useEffect for Player Spawn Collision Check
  useEffect(() => {
    let allExpectedElementsPlaced = true;
    if (NUM_TREES > 0 && placedTrees.length === 0) {
      allExpectedElementsPlaced = false;
    }
    if (junimoDefinitions.length > 0 && placedJunimos.length === 0) {
      allExpectedElementsPlaced = false;
    }
    if (NUM_ROAMING_NPCS_TO_SPAWN > 0 && ROAMING_NPC_IDS.length > 0 && placedRoamingNPCs.length === 0) {
      allExpectedElementsPlaced = false;
    }

    if (!allExpectedElementsPlaced) {
      // console.log("Player spawn check deferred: dynamic elements not yet placed.");
      return; // Wait until all expected dynamic elements have been processed
    }

    console.log("Checking player spawn collision (all expected elements processed)...");
    const finalCollidableObjectsForSpawnCheck = [
      ...Object.values(booths).map(booth => ({
        x: booth.position.x, y: booth.position.y, width: BOOTH_WIDTH, height: BOOTH_HEIGHT,
      })),
      ...Object.values(booths).map(booth => ({
        x: booth.position.x + 7, y: booth.position.y - 80, width: NPC_WIDTH, height: NPC_HEIGHT,
      })),
      ...placedJunimos
        .filter(junimo => !junimosFound.includes(junimo.id))
        .map(junimo => ({ x: junimo.position.x, y: junimo.position.y, width: junimo.width, height: junimo.height })),
      ...placedTrees.map(tree => ({
        x: tree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
        y: tree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
        width: TREE_STUMP_COLLISION_WIDTH, height: TREE_STUMP_COLLISION_HEIGHT,
      })),
      // --- UPDATED: Add roaming NPCs to spawn check ---
      ...placedRoamingNPCs.map(npc => ({
        x: npc.position.x, y: npc.position.y, width: npc.width, height: npc.height,
      })),
    ];

    const initialPlayerRect = { x: playerPosition.x, y: playerPosition.y, width: AVATAR_WIDTH, height: AVATAR_HEIGHT };
    let spawnCollision = false;
    for (const obj of finalCollidableObjectsForSpawnCheck) {
      if (checkCollision(initialPlayerRect, obj)) {
        spawnCollision = true;
        break;
      }
    }
    if (spawnCollision) {
      console.warn("Initial player position collides with an object. Moving to safe spawn.");
      setPlayerPosition(SAFE_SPAWN_POSITION);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placedTrees, placedJunimos, placedRoamingNPCs, playerPosition.x, playerPosition.y, junimosFound, setPlayerPosition]); // Added setPlayerPosition to deps

  // Effect to show Town Square prompt once when unlocked
  useEffect(() => {
    if (townSquareUnlocked && !townSquarePromptShown) {
      setShowTownSquarePrompt(true);
      setTownSquarePromptShown(true);
      console.log("Town Square unlocked, showing prompt.");
    }
  }, [townSquareUnlocked, townSquarePromptShown]);

  // Effect to activate final scene when player enters Town Square
  useEffect(() => {
    if (townSquareUnlocked && !finalSceneActive) {
      const playerInTownSquare =
        playerPosition.x >= TS_X &&
        playerPosition.x <= TS_X + TS_WIDTH &&
        playerPosition.y >= TS_Y &&
        playerPosition.y <= TS_Y + TS_HEIGHT;

      if (playerInTownSquare) {
        setFinalSceneActive(true);
        console.log("Player entered Town Square, final scene activated!");
      }
    }
    // Reverted: No longer stopping movement or clearing keys when finalSceneActive is true.
    // The existing keyboard listeners should correctly manage isMoving state.
  }, [playerPosition, townSquareUnlocked, finalSceneActive, setFinalSceneActive]);

  // --- Movement Loop ---
  const movePlayer = useCallback(() => {
    setPlayerPosition((prevPos: Position) => {
      let dx = 0;
      let dy = 0;

      if (keysPressed.current.has('w') || keysPressed.current.has('arrowup')) dy -= MOVEMENT_SPEED;
      if (keysPressed.current.has('s') || keysPressed.current.has('arrowdown')) dy += MOVEMENT_SPEED;
      if (keysPressed.current.has('a') || keysPressed.current.has('arrowleft')) dx -= MOVEMENT_SPEED;
      if (keysPressed.current.has('d') || keysPressed.current.has('arrowright')) dx += MOVEMENT_SPEED;

      // Normalize diagonal speed
      if (dx !== 0 && dy !== 0) {
        const factor = MOVEMENT_SPEED / Math.sqrt(dx*dx + dy*dy);
        dx *= factor;
        dy *= factor;
      }

      const currentX = prevPos.x;
      const currentY = prevPos.y;
      let potentialX = currentX + dx;
      let potentialY = currentY + dy;

      // Get all collidable objects - Use the memoized version from component scope
      // const collidableObjects = useMemo(() => [ <--- REMOVE THIS INNER useMemo
      //   // Booths
      //   ...Object.values(booths).map(booth => ({
      //     x: booth.position.x,
      //     y: booth.position.y,
      //     width: BOOTH_WIDTH,
      //     height: BOOTH_HEIGHT,
      //   })),
      //   // NPCs (position is relative to booth, adjust based on NPC.tsx logic)
      //   ...Object.values(booths).map(booth => ({
      //     x: booth.position.x + 7, 
      //     y: booth.position.y - 80, 
      //     width: NPC_WIDTH,
      //     height: NPC_HEIGHT,
      //   })),
      //   // Junimos (now from placedJunimos state, only active ones)
      //   ...placedJunimos
      //     .filter(junimo => !junimosFound.includes(junimo.id))
      //     .map(junimo => ({
      //       x: junimo.position.x,
      //       y: junimo.position.y,
      //       width: junimo.width, // Use defined width for collision
      //       height: junimo.height, // Use defined height for collision
      //     })),
      //   // Trees (using updated dimensions from gameData)
      //   ...trees.map(tree => ({
      //     x: tree.position.x,
      //     y: tree.position.y,
      //     width: tree.width,
      //     height: tree.height,
      //   })),
      // ], [placedJunimos, junimosFound]); // Dependencies for memoization <--- REMOVE THIS INNER useMemo

      // Check horizontal collision
      const playerRectX: { x: number, y: number, width: number, height: number } = { x: potentialX, y: currentY, width: AVATAR_WIDTH, height: AVATAR_HEIGHT };
      let collisionX = false;
      for (const obj of collidableObjects) {
        if (checkCollision(playerRectX, obj)) {
          collisionX = true;
          break;
        }
      }
      if (collisionX) {
        potentialX = currentX; // Don't move horizontally
      }

      // Check vertical collision
      const playerRectY: { x: number, y: number, width: number, height: number } = { x: potentialX, y: potentialY, width: AVATAR_WIDTH, height: AVATAR_HEIGHT }; // Use potentially updated potentialX
      let collisionY = false;
      for (const obj of collidableObjects) {
        if (checkCollision(playerRectY, obj)) {
          collisionY = true;
          break;
        }
      }
       if (collisionY) {
         potentialY = currentY; // Don't move vertically
       }

      // Clamp final position to world boundaries AFTER collision checks
      const clampedX = Math.max(0, Math.min(worldSize.width - AVATAR_WIDTH, potentialX));
      const clampedY = Math.max(0, Math.min(worldSize.height - AVATAR_HEIGHT, potentialY));

      // Only update state if position actually changed
      return (clampedX !== currentX || clampedY !== currentY)
        ? { x: clampedX, y: clampedY }
        : prevPos;
    });
    animationFrameId.current = requestAnimationFrame(movePlayer);
  }, [setPlayerPosition, worldSize.width, worldSize.height, AVATAR_WIDTH, AVATAR_HEIGHT, collidableObjects]);

  // --- Keyboard Listeners & Loop Control ---
  useEffect(() => {
    const movementKeys = new Set(['w', 'arrowup', 's', 'arrowdown', 'a', 'arrowleft', 'd', 'arrowright']);

    const handleKeyDown = (e: KeyboardEvent) => {
      const gameIsOpen = currentGameBoothId !== null && booths[currentGameBoothId as keyof typeof booths]?.miniGameType !== undefined;
      if (gameIsOpen) {
        return;
      }

      const key = e.key.toLowerCase();
      if (!movementKeys.has(key) || keysPressed.current.has(key)) return;

      keysPressed.current.add(key);
      const numMovementKeys = [...keysPressed.current].filter(k => movementKeys.has(k)).length;

      let newDirection: Direction = 'down'; // Default if somehow no direction matches
      if (key === 'w' || key === 'arrowup') newDirection = 'up';
      else if (key === 's' || key === 'arrowdown') newDirection = 'down';
      else if (key === 'a' || key === 'arrowleft') newDirection = 'left';
      else if (key === 'd' || key === 'arrowright') newDirection = 'right';
      
      setDirection(newDirection);
      
      if (numMovementKeys > 0 && !isMoving) { // Check current state before setting
          setIsMoving(true); 
      }
      
      if (animationFrameId.current === null) {
          animationFrameId.current = requestAnimationFrame(movePlayer);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const gameIsOpen = currentGameBoothId !== null && booths[currentGameBoothId as keyof typeof booths]?.miniGameType !== undefined;
      if (gameIsOpen) {
        return;
      }
      
      const key = e.key.toLowerCase();
      if (!movementKeys.has(key)) return;
      
      keysPressed.current.delete(key);

      const remainingMovementKeys = [...keysPressed.current].filter(k => movementKeys.has(k));
      
      if (remainingMovementKeys.length === 0) {
        setIsMoving(false);
        if (animationFrameId.current !== null) {
           cancelAnimationFrame(animationFrameId.current);
           animationFrameId.current = null;
        }
      } else {
        // Update direction based on last remaining key
        const lastRemainingKey = remainingMovementKeys[remainingMovementKeys.length - 1]; 
        let newDirection: Direction = 'down'; // Default
        if (lastRemainingKey === 'w' || lastRemainingKey === 'arrowup') newDirection = 'up';
        else if (lastRemainingKey === 's' || lastRemainingKey === 'arrowdown') newDirection = 'down';
        else if (lastRemainingKey === 'a' || lastRemainingKey === 'arrowleft') newDirection = 'left';
        else if (lastRemainingKey === 'd' || lastRemainingKey === 'arrowright') newDirection = 'right';
        setDirection(newDirection);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    // Initial check/start loop if needed
    if ([...keysPressed.current].filter(k => movementKeys.has(k)).length > 0) {
       setIsMoving(true);
       animationFrameId.current = requestAnimationFrame(movePlayer);
    }

    // Cleanup
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (animationFrameId.current !== null) {
         cancelAnimationFrame(animationFrameId.current);
         animationFrameId.current = null;
      }
      keysPressed.current.clear();
      // Avoid setting state in cleanup if component might unmount rapidly
      // setIsMoving(false); 
    };
  }, [setDirection, setIsMoving, movePlayer, currentGameBoothId, isMoving]); // ADDED isMoving, REMOVED checkCollision

  // Style for the fairground area (viewport)
  const fairgroundStyle: React.CSSProperties = {
    position: 'relative',
    width: `${viewportSize.width}px`,
    height: `${viewportSize.height}px`,
    backgroundColor: '#5D8A27', // Darker base green for pixel style
    margin: '0 auto',
    border: '2px solid #654321',
    overflow: 'hidden',
  };

  // Style for the world area (inner content that moves)
  const worldStyle: React.CSSProperties = {
    position: 'absolute',
    width: `${worldSize.width}px`,
    height: `${worldSize.height}px`,
    // Translate based on camera, then scale
    transform: `scale(${ZOOM_FACTOR}) translate(${-cameraPosition.x}px, ${-cameraPosition.y}px)`,
    transformOrigin: 'top left', // Scale from the top-left corner
  };

  // Create a grid pattern for the grass using box-shadow
  const grassPatternStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Reverted to a denser, more subtle pixelated grass texture
    backgroundImage: `
      linear-gradient(45deg, #6EAB3C 25%, transparent 25%),
      linear-gradient(-45deg, #6EAB3C 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #5D8A27 75%),
      linear-gradient(-45deg, transparent 75%, #5D8A27 75%),
      linear-gradient(#73B040 1px, transparent 1px), 
      linear-gradient(90deg, #73B040 1px, transparent 1px)
    `,
    backgroundSize: '6px 6px, 6px 6px, 6px 6px, 6px 6px, 3px 3px, 3px 3px',
    backgroundPosition: '0 0, 3px 3px, 3px 3px, 0 0, 0 0, 0 0',
    opacity: 0.9,
    width: '100%',
    height: '100%',
  };

  // Create some decoration for the fairground
  // const decorations = [
  //   { top: 50, left: 50, size: 30, color: '#F1C40F' },  // Yellow decoration
  //   { top: 150, left: 700, size: 25, color: '#E74C3C' }, // Red decoration
  //   { top: 400, left: 200, size: 40, color: '#3498DB' }, // Blue decoration
  //   { top: 500, left: 600, size: 35, color: '#2ECC71' }, // Green decoration
  //   // Add more decorations throughout the larger world
  //   { top: 800, left: 800, size: 45, color: '#9B59B6' }, // Purple decoration
  //   { top: 1200, left: 300, size: 35, color: '#F39C12' }, // Orange decoration
  //   { top: 1500, left: 1500, size: 50, color: '#16A085' }, // Teal decoration
  //   { top: 700, left: 1600, size: 40, color: '#E74C3C' }, // Red decoration
  // ];

  // Handle Junimo click
  const handleJunimoClick = useCallback((junimoId: string, junimoPosition: Position) => {
    // Find the Junimo definition to get its image for the feedback
    const definition = junimoDefinitions.find(j => j.id === junimoId);
    if (definition) {
      setJunimoFeedback({ 
        id: junimoId, 
        image: definition.image, 
        name: `Junimo ${junimoId.replace('junimo', '')} found!`, // Simple name for feedback
        position: junimoPosition // Store position for animation placement
      });
      setTimeout(() => {
        setJunimoFeedback(null);
      }, 2500); // Display feedback for 2.5 seconds
    }
    addFoundJunimo(junimoId); // This will also make the Junimo disappear from the map via junimoElements filter
  }, [addFoundJunimo]);

  // Create path elements from game data, memoized to prevent re-calculation on every render
  const pathElements = useMemo(() => {
    return pathSegments.map((segment, index) => {
      const textures = segment.type === 'dirt' ? dirtPathTextures :
                       segment.type === 'gravel' ? gravelPathTextures :
                       stonePathTextures;
      
      let variationSeed = index;
      if (segment.id && typeof segment.id === 'string') {
        const idNum = parseInt(segment.id.split('-').pop() || '', 10);
        if (!isNaN(idNum)) {
          variationSeed = idNum;
        }
      }

      let textureIndexToUse = variationSeed % textures.length;
      if ('textureVariation' in segment && typeof segment.textureVariation === 'number') {
        textureIndexToUse = segment.textureVariation % textures.length;
      }

      const texture = textures[textureIndexToUse];
      
      let backgroundSizeIndex = 0;
      if (segment.type === 'dirt') {
        backgroundSizeIndex = textureIndexToUse % 2 === 0 ? 0 : 2; // Default or alternate for dirt
      } else if (segment.type === 'gravel') {
        if (textureIndexToUse === 1 && textures === gravelPathTextures) backgroundSizeIndex = 1; // Gravel variation 2 (finer grain)
        else backgroundSizeIndex = textureIndexToUse % 2 === 0 ? 0 : 2; // Default or alternate for gravel
      } else if (segment.type === 'stone') {
        if (textureIndexToUse === 1 && textures === stonePathTextures) backgroundSizeIndex = 4; // Stone variation 2 (cobblestone)
        else if (textureIndexToUse === 2 && textures === stonePathTextures) backgroundSizeIndex = 5; // Stone variation 3 (cracked)
        else backgroundSizeIndex = 3; // Default for stone (standard)
      }

      const backgroundSize = pathTextureBackgroundSizes[backgroundSizeIndex];

      const pathStyle: React.CSSProperties = {
        position: 'absolute',
        left: `${segment.rect.x}px`,
        top: `${segment.rect.y}px`,
        width: `${segment.rect.width}px`,
        height: `${segment.rect.height}px`,
        backgroundImage: texture,
        backgroundColor: segment.type === 'dirt' ? '#A0522D' : segment.type === 'gravel' ? '#B0B0B0' : '#696969', // Base color
        backgroundSize: backgroundSize,
        backgroundRepeat: 'repeat', // Ensure repeat for patterns
        zIndex: 1, // Ensure paths are below other elements
      };

      if (segment.type === 'stone') {
        pathStyle.border = '1px solid #555'; // Add a border to stone paths
        pathStyle.boxSizing = 'border-box'; // Ensure border doesn't add to dimensions
      }

      return <div key={segment.id} style={pathStyle} />;
    });
  }, []); // pathSegments is from gameData and stable

  // Create tree elements from game data
  const treeElements = useMemo(() => placedTrees.map((tree: PlacedTree) => { 
    const playerFeetY = playerPosition.y + AVATAR_HEIGHT;
    const treeStumpTopY = tree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10;
    
    // If player's feet are above or at the tree's stump top, player is behind it, so tree is in front.
    const dynamicZIndex = playerFeetY <= treeStumpTopY ? 6 : 4; 

    return (
      <div
        key={tree.id}
        style={{
          position: 'absolute',
          top: `${tree.position.y}px`,
          left: `${tree.position.x}px`,
          width: `${tree.spriteSheet.width}px`,
          height: `${tree.spriteSheet.height}px`,
          backgroundImage: `url('${tree.spriteSheet.src}')`,
          backgroundPosition: `-${tree.spriteSheet.x}px -${tree.spriteSheet.y}px`,
          backgroundRepeat: 'no-repeat',
          zIndex: dynamicZIndex, // Dynamic zIndex
          animation: `treeSway 3s ease-in-out infinite alternate ${tree.animationDelay}`, 
        }}
      />
    );
  }), [placedTrees, playerPosition.y, AVATAR_HEIGHT]); // Added playerPosition.y and AVATAR_HEIGHT to dependencies

  // Create flower elements
  const flowerElements = useMemo(() => placedFlowers.map((flower: PlacedFlower) => { 
    // Calculate scaling factors based on desired render size vs. original sprite segment size
    const scaleFactorX = flower.width / flower.spriteSheet.width; 
    const scaleFactorY = flower.height / flower.spriteSheet.height;

    return (
      <div // Outer viewport div
        key={flower.id}
        style={{
          position: 'absolute',
          top: `${flower.position.y}px`,
          left: `${flower.position.x}px`,
          width: `${flower.width}px`, // Desired rendered width (e.g., 24px)
          height: `${flower.height}px`,// Desired rendered height (e.g., 24px)
          overflow: 'hidden',      // Essential for clipping
          zIndex: 2,
          animation: `flowerSway 2.5s ease-in-out infinite alternate ${flower.animationDelay}`, // Add flower sway
        }}
      >
        <div // Inner div for displaying and scaling the sprite
          style={{
            width: `${flower.spriteSheet.width}px`, // Original sprite segment width (e.g., 200px)
            height: `${flower.spriteSheet.height}px`,// Original sprite segment height (e.g., 250px)
            backgroundImage: `url(${flower.spriteSheet.src})`,
            backgroundPosition: `-${flower.spriteSheet.x}px -${flower.spriteSheet.y}px`,
            backgroundRepeat: 'no-repeat',
            transformOrigin: 'top left',
            transform: `scale(${scaleFactorX}, ${scaleFactorY})`,
            imageRendering: 'pixelated', // For crisp scaling
          }}
        />
      </div>
    );
  }), [placedFlowers]); // Use placedFlowers

  // Create new decoration elements
  const newDecorationElements = useMemo(() => newDecorations.map((decor) => {
    let backgroundColor = '#A9A9A9'; // Default dark grey for rocks
    if (decor.type === 'log') backgroundColor = '#8B4513'; // Brown for log
    else if (decor.type === 'fence_post') backgroundColor = '#A0522D'; // Sienna for fence
    else if (decor.type === 'flower_pot') backgroundColor = '#D2691E'; // Chocolate for pot

    return (
      <div
        key={decor.id}
        style={{
          position: 'absolute',
          top: `${decor.position.y}px`,
          left: `${decor.position.x}px`,
          width: `${decor.width}px`,
          height: `${decor.height}px`,
          backgroundColor: backgroundColor,
          borderRadius: decor.type === 'rock_small' || decor.type === 'rock_large' ? '30%' : '2px',
          zIndex: 2, // Decorations generally at a lower z-index
        }}
      />
    );
  }), []); // newDecorations is static game data

  // --- Mini Game Handling ---
  const handleOpenMiniGame = useCallback((boothId: string) => {
    const booth = booths[boothId as keyof typeof booths]; 
    if (!booth || !booth.miniGameType) { 
      console.error(`Booth with id ${boothId} not found or has no miniGameType.`);
      setActiveMiniGame(null); 
      return;
    }
    
    setActiveMiniGame({ type: booth.miniGameType, boothId: booth.id });
    setCurrentGameBoothId(boothId); 

    setIsMemoryGameOpen(booth.miniGameType === 'MemoryGame'); // RESTORED
    setIsRythmGameOpen(booth.miniGameType === 'RythmGame'); // RESTORED
    setIsWhackABfGameOpen(booth.miniGameType === 'whackABF'); // RESTORED
    setIsStrandsGameOpen(booth.miniGameType === 'strands'); // ADDED for StrandsGame

  }, [setCurrentGameBoothId, setActiveMiniGame, setIsMemoryGameOpen, setIsRythmGameOpen, setIsWhackABfGameOpen, setIsStrandsGameOpen ]); // Adjusted dependencies

  const handleCloseMiniGame = useCallback(() => {
    setActiveMiniGame(null); 
    setCurrentGameBoothId(null);
    setIsMemoryGameOpen(false); // RESTORED
    setIsRythmGameOpen(false); // RESTORED
    setIsWhackABfGameOpen(false); // RESTORED
    setIsStrandsGameOpen(false); // ADDED for StrandsGame
  }, [setCurrentGameBoothId, setActiveMiniGame, setIsMemoryGameOpen, setIsRythmGameOpen, setIsWhackABfGameOpen, setIsStrandsGameOpen]); // Adjusted dependencies

  // Create booth elements from the game data
  const boothElements = useMemo(() => Object.values(booths).map((booth) => (
    <div
      key={booth.id}
      onClick={() => {
        console.log(`Clicked on booth: ${booth.name}, attempting to open game...`);
        handleOpenMiniGame(booth.id);
      }}
      style={{
        position: 'absolute',
        top: `${booth.position.y}px`,
        left: `${booth.position.x}px`,
        width: '70px', // Slightly larger
        height: '70px',// Slightly larger
        backgroundColor: '#A0522D', // Changed color for more 'wooden' look
        border: '4px solid #5C3317', // Darker border
        borderRadius: '8px', // More rounded
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        color: 'white',
        fontWeight: 'bold',
        fontSize: '11px', // Slightly larger text
        boxShadow: '0 5px 10px rgba(0,0,0,0.4)', // Enhanced shadow
        cursor: 'pointer',
        zIndex: 7, // Increased zIndex for booths
      }}
    >
      {booth.name}
    </div>
  )), [handleOpenMiniGame]); // booths is static game data

  // Create NPC elements from the game data
  const npcElements = useMemo(() => {
    let elements: JSX.Element[] = [];

    // Regular booth NPCs (only if final scene is not active)
    if (!finalSceneActive) {
      const boothNpcElements = Object.values(booths).map((booth) => {
        const npcData = characters[booth.characterId];
        if (!npcData) return null;

        const playerFeetY = playerPosition.y + AVATAR_HEIGHT;
        const npcActualY = booth.position.y - 80; 
        const npcBaseY = npcActualY + NPC_HEIGHT; 
        const dynamicZIndex = playerFeetY <= npcBaseY ? 6 : 4;

        return (
          <NPC
            key={`npc-booth-${booth.id}`}
            characterId={booth.characterId}
            boothId={booth.id} // Pass boothId for booth NPCs
            position={{
              x: booth.position.x + 7, 
              y: npcActualY,
            }}
            styleProps={{ zIndex: dynamicZIndex }}
          />
        );
      }).filter(Boolean) as JSX.Element[];
      elements = elements.concat(boothNpcElements);

      // --- NEW: Render Roaming NPCs (if not in final scene) ---
      placedRoamingNPCs.forEach(npc => {
        const npcData = characters[npc.characterId];
        if (!npcData) return; 

        const playerFeetY = playerPosition.y + AVATAR_HEIGHT;
        const npcBaseY = npc.position.y + npc.height;
        const dynamicZIndex = playerFeetY <= npcBaseY ? 6 : 4; 

        elements.push(
          <NPC
            key={`npc-roaming-${npc.characterId}`}
            characterId={npc.characterId}
            position={npc.position}
            // No boothId for roaming NPCs
            styleProps={{ zIndex: dynamicZIndex }}
          />
        );
      });
    }

    // NPCs in Town Square for the final scene
    if (finalSceneActive) {
      // Spacing from border for roaming NPCs
      const borderOffset = 15; 

      const finalSceneNpcPositions: Record<string, Position> = {
        // Original NPCs remain relatively central
        [ME_NPC_ID]: { x: TS_X + TS_WIDTH / 2 - NPC_WIDTH / 2, y: TS_Y + TS_HEIGHT / 2 - NPC_HEIGHT / 2 + 30 },
        [characters.levi.id]: { x: TS_X + TS_WIDTH / 2 - 100 - NPC_WIDTH / 2, y: TS_Y + TS_HEIGHT / 2 - 70 - NPC_HEIGHT / 2 },
        [characters.megumi.id]: { x: TS_X + TS_WIDTH / 2 + 100 - NPC_WIDTH / 2, y: TS_Y + TS_HEIGHT / 2 - 70 - NPC_HEIGHT / 2 },
        [characters.bakugo.id]: { x: TS_X + TS_WIDTH / 2 - NPC_WIDTH / 2, y: TS_Y + TS_HEIGHT / 2 - 110 - NPC_HEIGHT / 2 },
        [characters.mimikyu.id]: { x: TS_X + TS_WIDTH / 2 - 150 - NPC_WIDTH /2, y: TS_Y + TS_HEIGHT /2 -0 - NPC_HEIGHT /2},
        [characters.sofie.id]: { x: TS_X + TS_WIDTH / 2 + 150 - NPC_WIDTH / 2, y: TS_Y + TS_HEIGHT / 2 - NPC_HEIGHT / 2 },
        
        // Roaming NPCs placed OUTSIDE the border of the Town Square
        // TS_X = 800, TS_Y = 850, TS_WIDTH = 400, TS_HEIGHT = 300
        // NPC_WIDTH approx 35, NPC_HEIGHT approx 64

        // Top border (outside)
        [characters.hellokitty.id]: { x: TS_X + 70 - NPC_WIDTH / 2, y: TS_Y - NPC_HEIGHT - borderOffset },
        [characters.cinnamoroll.id]: { x: TS_X + TS_WIDTH - 70 - NPC_WIDTH / 2, y: TS_Y - NPC_HEIGHT - borderOffset },

        // Left border (outside)
        [characters.kuromi.id]: { x: TS_X - NPC_WIDTH - borderOffset, y: TS_Y + TS_HEIGHT / 2 - NPC_HEIGHT / 2 },

        // Right border (outside)
        [characters.toga.id]: { x: TS_X + TS_WIDTH + borderOffset, y: TS_Y + TS_HEIGHT / 2 - NPC_HEIGHT / 2 + 30}, // Slightly lower on right

        // Bottom border (outside) - Grouped closer to the center bottom exit point
        [characters.taylor.id]: { x: TS_X + TS_WIDTH / 2 - NPC_WIDTH / 2, y: TS_Y + TS_HEIGHT + borderOffset },
      };

      const uniqueCharacterIdsInScene = new Set<string>();
      elements = []; // Reset elements for final scene, as roaming NPCs aren't part of it by default

      // Add ME_NPC_ID first if defined
      if (characters[ME_NPC_ID] && finalSceneNpcPositions[ME_NPC_ID]) {
        elements.push(
          <NPC
            key={`npc-${ME_NPC_ID}-final`}
            characterId={ME_NPC_ID}
            position={finalSceneNpcPositions[ME_NPC_ID]}
            styleProps={{ zIndex: 6 }} 
          />
        );
        uniqueCharacterIdsInScene.add(ME_NPC_ID);
      }

      // Iterate over all characters defined in finalSceneNpcPositions
      for (const charId in finalSceneNpcPositions) {
        if (charId !== ME_NPC_ID && characters[charId] && !uniqueCharacterIdsInScene.has(charId)) {
          const isBoothChar = Object.values(booths).some(b => b.characterId === charId);
          const isRoamingChar = ROAMING_NPC_IDS.includes(charId); // Check if it's one of the roaming types
          const keySuffix = isBoothChar ? `-final-booth-${charId}` : 
                            isRoamingChar ? `-final-roaming-${charId}` : `-final-direct-${charId}`;
          
          elements.push(
            <NPC
              key={`npc${keySuffix}`}
              characterId={charId}
              position={finalSceneNpcPositions[charId]}
              styleProps={{ zIndex: 5 }}
              // boothId is not applicable for final scene NPCs unless they are specifically tied to a booth action there
            />
          );
          uniqueCharacterIdsInScene.add(charId);
        }
      }
    }
    return elements;
  }, [playerPosition, AVATAR_HEIGHT, finalSceneActive, placedRoamingNPCs]); // Removed static data & constants: booths, characters, TS_X, TS_Y, TS_WIDTH, TS_HEIGHT, ME_NPC_ID
  
  // Create Junimo elements
  const junimoElements = useMemo(() => {
    let elements: JSX.Element[] = [];
    // Junimos on the map (not yet found)
    if (!finalSceneActive) {
        elements = elements.concat(placedJunimos
        .filter(junimo => !junimosFound.includes(junimo.id))
        .map((junimo) => (
          <img
            key={junimo.id}
            src={process.env.PUBLIC_URL + junimo.image}
            alt={`Junimo ${junimo.id}`}
            onClick={() => handleJunimoClick(junimo.id, junimo.position)}
            style={{
              position: 'absolute',
              top: `${junimo.position.y}px`,
              left: `${junimo.position.x}px`,
              width: `${junimo.width}px`,
              height: `${junimo.height}px`,
              boxShadow: '0 0 10px rgba(0,0,0,0.3)',
              cursor: 'pointer',
              animation: 'bounce 1s infinite alternate',
              zIndex: 4,
            }}
          />
        )));
    }

    // Junimos in the Town Square for the final scene
    if (finalSceneActive) {
      const finalSceneJunimoPositions: Position[] = [
        // 5 Junimos in an arc in front of ME_NPC
        // ME_NPC_ID is roughly at y = TS_Y + TS_HEIGHT / 2 + 30 = 850 + 150 + 30 = 1030 (top edge)
        // Junimos will be around y = 1030 + NPC_HEIGHT + 20 = 1030 + 64 + 20 = 1114
        { x: TS_X + TS_WIDTH / 2 - JUNIMO_WIDTH / 2, y: TS_Y + TS_HEIGHT / 2 + 80 }, // Center Junimo
        { x: TS_X + TS_WIDTH / 2 - JUNIMO_WIDTH / 2 - 50, y: TS_Y + TS_HEIGHT / 2 + 70 }, // Left 1
        { x: TS_X + TS_WIDTH / 2 - JUNIMO_WIDTH / 2 + 50, y: TS_Y + TS_HEIGHT / 2 + 70 }, // Right 1
        { x: TS_X + TS_WIDTH / 2 - JUNIMO_WIDTH / 2 - 100, y: TS_Y + TS_HEIGHT / 2 + 80  }, // Far Left
        { x: TS_X + TS_WIDTH / 2 - JUNIMO_WIDTH / 2 + 100, y: TS_Y + TS_HEIGHT / 2 + 80 }, // Far Right
      ];

      junimosFound.forEach((junimoId, index) => {
        const definition = junimoDefinitions.find(j => j.id === junimoId);
        if (definition && index < finalSceneJunimoPositions.length) {
          elements.push(
            <img
              key={`junimo-${junimoId}-final`}
              src={process.env.PUBLIC_URL + definition.image}
              alt={`Junimo ${definition.id} - Final Scene`}
              style={{
                position: 'absolute',
                top: `${finalSceneJunimoPositions[index].y}px`,
                left: `${finalSceneJunimoPositions[index].x}px`,
                width: `${JUNIMO_WIDTH}px`, // Use JUNIMO_WIDTH
                height: `${JUNIMO_HEIGHT}px`,// Use JUNIMO_HEIGHT
                animation: 'bounce 1s infinite alternate',
                zIndex: 5, 
              }}
            />
          );
        }
      });
    }
    return elements;
  }, [placedJunimos, junimosFound, handleJunimoClick, finalSceneActive]);

  // Minimap configuration
  const minimapSize = 150;
  const minimapScale = minimapSize / Math.max(worldSize.width, worldSize.height);
  
  // Minimap styles
  const minimapStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: '10px',
    left: '10px',
    width: `${minimapSize}px`,
    height: `${minimapSize}px`,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    border: '2px solid #654321',
    borderRadius: '5px',
    overflow: 'hidden',
    zIndex: 100,
  };
  
  // Viewport indicator on minimap
  const viewportIndicatorStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${cameraPosition.y * minimapScale}px`,
    left: `${cameraPosition.x * minimapScale}px`,
    width: `${displayAreaWidth * minimapScale}px`, // Use displayAreaWidth
    height: `${displayAreaHeight * minimapScale}px`, // Use displayAreaHeight
    border: '2px solid white',
    boxSizing: 'border-box',
  };
  
  // Player indicator on minimap
  const playerIndicatorStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${playerPosition.y * minimapScale}px`,
    left: `${playerPosition.x * minimapScale}px`,
    width: '6px',
    height: '6px',
    backgroundColor: 'red',
    borderRadius: '50%',
    transform: 'translate(-50%, -50%)',
    zIndex: 101,
  };

  // Booth indicators on minimap
  const boothIndicators = useMemo(() => Object.values(booths).map((booth) => {
    const isCompleted = boothStates[booth.id]?.gamePlayed || false;
    return (
      <div
        key={`minimap-${booth.id}`}
        style={{
          position: 'absolute',
          top: `${booth.position.y * minimapScale}px`,
          left: `${booth.position.x * minimapScale}px`,
          width: '8px', // Increased size for checkmark visibility
          height: '8px',
          backgroundColor: isCompleted ? '#00FF00' : '#8B4513', // Green if completed (using hex)
          borderRadius: isCompleted ? '0' : '50%', // Square for check, circle otherwise
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '6px',
          zIndex: 3, // Added zIndex for booth indicators
        }}
      >
        {isCompleted ? '✔' : ''}
      </div>
    );
  }), [boothStates, minimapScale]); // Removed static booths data

  // --- NEW: Roaming NPC indicators on minimap ---
  const roamingNpcIndicators = useMemo(() => placedRoamingNPCs.map((npc) => {
    // Potentially use character data to give unique colors if desired
    // const characterData = characters[npc.characterId];
    // const color = characterData ? getCharacterColorById(npc.characterId) : '#FF00FF'; // Default to magenta

    return (
      <div
        key={`minimap-roaming-${npc.characterId}`}
        style={{
          position: 'absolute',
          top: `${npc.position.y * minimapScale}px`,
          left: `${npc.position.x * minimapScale}px`,
          width: '6px', // Smaller dot for NPCs
          height: '6px',
          backgroundColor: '#FF00FF', // Bright magenta for visibility
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 4, // Slightly above booth indicators if needed, or same (3)
        }}
      />
    );
  }), [placedRoamingNPCs, minimapScale]);

  return (
    <div className="fairground" style={fairgroundStyle}>
      <div className="world" style={worldStyle}>
        {/* Grass pattern */}
        <div style={grassPatternStyle}></div>
        
        {/* Decorations */}
        {/* {decorations.map((dec, index) => (
          <div
            key={index}
            style={{
              position: 'absolute',
              top: `${dec.top}px`,
              left: `${dec.left}px`,
              width: `${dec.size}px`,
              height: `${dec.size}px`,
              backgroundColor: dec.color,
              borderRadius: '50%',
              boxShadow: '0 0 10px rgba(0,0,0,0.3)',
            }}
          />
        ))} */}
        
        {/* Paths */}
        {pathElements}

        {/* Trees */}
        {treeElements}

        {/* Flowers */}
        {flowerElements}

        {/* New Decorations - Rendered before flowers */}
        {newDecorationElements}

        {/* Booths */}
        {boothElements}
        
        {/* NPCs */}
        {npcElements}
        
        {/* Junimos */}
        {junimoElements}
        
        {/* Avatar */}
        <Avatar />

        {/* Junimo Collection Feedback Animation */}
        {junimoFeedback && (
          <div 
            key={`feedback-${junimoFeedback.id}`} 
            className="junimo-feedback-animation" 
            style={{
              position: 'absolute', 
              top: `${junimoFeedback.position.y - 30}px`, // Adjusted for new animation scale
              left: `${junimoFeedback.position.x - 37.5}px`, // Adjusted for new animation scale (75px width / 2)
              zIndex: 200, 
              textAlign: 'center',
              animation: 'junimoCollectedAnimation 2.5s ease-out forwards' 
            }}
          >
            <img 
              src={process.env.PUBLIC_URL + junimoFeedback.image} 
              alt={junimoFeedback.name} 
              style={{ width: '75px', height: '75px', marginBottom: '5px' }} // Made image larger
            />
            <p style={{
              color: '#FFD700', // Gold color
              backgroundColor: 'rgba(0,0,0,0.7)',
              padding: '2px 8px',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 'bold',
            }}>
              {junimoFeedback.name}
            </p>
          </div>
        )}
      </div>
      
      {/* Minimap */}
      <div style={minimapStyle}>
        {/* World representation */}
        <div 
          style={{ 
            width: `${worldSize.width * minimapScale}px`, 
            height: `${worldSize.height * minimapScale}px`,
            backgroundColor: '#88b040',
            position: 'relative',
          }}
        >
          {/* Path indicators on minimap */}
          {pathSegments.map(segment => (
            <div
              key={`minimap-path-${segment.id}`}
              style={{
                position: 'absolute',
                top: `${segment.rect.y * minimapScale}px`,
                left: `${segment.rect.x * minimapScale}px`,
                width: `${segment.rect.width * minimapScale}px`,
                height: `${segment.rect.height * minimapScale}px`,
                backgroundColor: segment.type === 'stone' ? '#A9A9A9' : segment.type === 'gravel' ? '#D3D3D3' : '#D2B48C',
                zIndex: 1, // Ensure paths are below other indicators
              }}
            />
          ))}
          {/* Town Square indicator on minimap */}
          <div
            key="minimap-town-square"
            style={{
              position: 'absolute',
              top: `${TS_Y * minimapScale}px`,
              left: `${TS_X * minimapScale}px`,
              width: `${TS_WIDTH * minimapScale}px`,
              height: `${TS_HEIGHT * minimapScale}px`,
              backgroundColor: 'rgb(128, 128, 128)', // Made opaque
              border: '1px solid #5A5A5A', 
              zIndex: 2, 
            }}
          />
          {/* Booth indicators */}
          {boothIndicators}
          
          {/* --- NEW: Roaming NPC indicators --- */}
          {roamingNpcIndicators}

          {/* Viewport indicator */}
          <div style={viewportIndicatorStyle}></div>
          
          {/* Player indicator */}
          <div style={playerIndicatorStyle}></div>
        </div>
      </div>

      {/* NEW Objective Tracker */}
      <ObjectiveTracker />
      
      {/* Dialogue Box */}
      <DialogueBox />

      {/* Memory Game Modal */} 
      {isMemoryGameOpen && currentGameBoothId && (
        <MemoryGame 
          boothId={currentGameBoothId} 
          onClose={handleCloseMiniGame} 
        />
      )}
      
      {/* Rythm Game Modal */}
      {isRythmGameOpen && currentGameBoothId && (
        <RythmGame 
          boothId={currentGameBoothId} 
          onClose={handleCloseMiniGame} 
        />
      )}
      
      {/* WhackABf Game Modal */}
      {isWhackABfGameOpen && currentGameBoothId && (
        <WhackABfGame 
          boothId={currentGameBoothId} 
          onClose={handleCloseMiniGame} 
        />
      )}

      {/* Strands Game Modal */} {/* ADDED BLOCK START */}
      {isStrandsGameOpen && currentGameBoothId && (
        <StrandsGame 
          boothId={currentGameBoothId} 
          onClose={handleCloseMiniGame} 
        />
      )}
      {/* ADDED BLOCK END */}

      {/* Tower Tycoon Game Modal */}
      {currentGameBoothId && booths[currentGameBoothId as keyof typeof booths]?.miniGameType === 'TowerTycoonGame' && (
        <TowerTycoonGame 
          key={currentGameBoothId} 
          boothId={currentGameBoothId} 
          onClose={handleCloseMiniGame} 
        />
      )}

      {/* Town Square Unlocked Prompt Modal */}
      {showTownSquarePrompt && (
        <div className="simple-modal-overlay">
          <div className="simple-modal-content">
            <h3>Congratulations!</h3>
            <p>You've completed all the tasks and found all the Junimos!</p>
            <p>Please head to the newly opened <strong>Town Square</strong> for a special surprise!</p>
            <p>(It's in the middle of the fairground)</p>
            <button onClick={() => setShowTownSquarePrompt(false)}>Okay!</button>
          </div>
        </div>
      )}
      
      {/* Debug info */}
      <div style={{ position: 'absolute', top: '10px', left: '10px', color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: '5px', zIndex: 100 }}>
        Position: x={playerPosition.x.toFixed(0)}, y={playerPosition.y.toFixed(0)}
        <br />
        Camera: x={cameraPosition.x.toFixed(0)}, y={cameraPosition.y.toFixed(0)}
        <br /> {/* Dev Button */} 
        <button 
          onClick={completeAllObjectives} 
          style={devButtonStyle}
        >
          DEV: Complete All
        </button>
      </div>
      
      {/* Add some CSS animations and modal styles */}
      <style>
        {`
          .simple-modal-overlay {
            position: fixed; /* Use fixed to cover the whole screen */
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.6); /* Darker overlay */
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000; /* High z-index to be on top of everything */
          }

          .simple-modal-content {
            background-color: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
            text-align: center;
            max-width: 500px; /* Max width for the modal */
            color: #333; /* Darker text color for readability */
          }
          
          .simple-modal-content h3 {
            color: #333;
            margin-top: 0;
          }

          .simple-modal-content p {
            margin-bottom: 15px;
            line-height: 1.6;
          }

          .simple-modal-content button {
            background-color: #4CAF50; /* Green button */
            color: white;
            padding: 12px 25px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-size: 16px;
            transition: background-color 0.3s ease;
          }

          .simple-modal-content button:hover {
            background-color: #45a049;
          }

          @keyframes bounce {
            from { transform: translateY(0); }
            to { transform: translateY(-5px); }
          }
          
          @keyframes pulse {
            from { transform: translateX(-50%) scale(0.8); }
            to { transform: translateX(-50%) scale(1.2); }
          }

          @keyframes treeSway {
            0% { transform: rotate(0deg) translateX(0px); }
            50% { transform: rotate(0.8deg) translateX(1px); }
            100% { transform: rotate(0deg) translateX(0px); }
          }

          @keyframes flowerSway {
            0% { transform: rotate(0deg); }
            50% { transform: rotate(5deg); }
            100% { transform: rotate(0deg); }
          }

          @keyframes junimoCollectedAnimation {
            0% {
              transform: scale(0.5) translateY(0) rotate(0deg);
              opacity: 0.5;
            }
            20% {
              transform: scale(1.3) translateY(-30px) rotate(-15deg);
              opacity: 1;
            }
            40% {
              transform: scale(1.1) translateY(-20px) rotate(10deg);
            }
            60% {
              transform: scale(1.2) translateY(-40px) rotate(-10deg);
            }
            80% {
              transform: scale(1.0) translateY(-10px) rotate(5deg);
              opacity: 1;
            }
            100% {
              transform: scale(0.8) translateY(50px) rotate(0deg);
              opacity: 0;
            }
          }

          .game-completed-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 2000; // Higher than other modals
            animation: fadeInBlackOverlay 1.5s forwards;
          }

          .game-completed-content {
            color: white;
            text-align: center;
            opacity: 0;
            animation: fadeInContent 1s 1.5s forwards; // Start after overlay fades in
            padding: 20px;
            background-color: rgba(20, 20, 20, 0.7); 
            border-radius: 10px;
          }
          
          .game-completed-content h2 {
            font-size: 3em;
            margin-bottom: 20px;
          }

          .game-completed-content button {
            background-color: #4CAF50;
            color: white;
            padding: 15px 30px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            font-size: 1.2em;
            transition: background-color 0.3s ease;
            margin-top: 20px;
          }

          .game-completed-content button:hover {
            background-color: #45a049;
          }

          @keyframes fadeInBlackOverlay {
            from { background-color: rgba(0, 0, 0, 0); }
            to { background-color: rgba(0, 0, 0, 0.95); } /* Darker final state */
          }

          @keyframes fadeInContent {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}
      </style>

      {/* Game Completed Overlay */}
      {gameCompleted && (
        <div className="game-completed-overlay">
          <div className="game-completed-content">
            <h2>Game Complete!</h2>
            <p>Thank you for playing!</p>
            <button onClick={resetGameForPlayAgain}>Play Again</button>
          </div>
        </div>
      )}
    </div>
  );
};

// Style for the dev button (can be moved to a CSS file or kept inline)
const devButtonStyle: React.CSSProperties = {
  backgroundColor: '#ff4757',
  color: 'white',
  border: 'none',
  padding: '5px 10px',
  marginTop: '5px',
  cursor: 'pointer',
  borderRadius: '3px',
  fontSize: '10px',
  fontWeight: 'bold',
};

export default Fairground; 