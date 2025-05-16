import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import Avatar from './Avatar';
import NPC from './NPC';
import DialogueBox from './DialogueBox';
import MemoryGame from './MemoryGame';
import RythmGame from './RythmGame';
import WhackABfGame from './WhackABfGame';
import { useGame, Direction, Position } from '../contexts/GameContext';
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
const NUM_FLOWERS = 150; // Increased number of flowers
const FLOWER_RENDER_WIDTH = 24; // Decreased flower size
const FLOWER_RENDER_HEIGHT = 24; // Decreased flower size
const TREE_WIDTH = TREE_SPRITE_BASE_WIDTH; 
const TREE_HEIGHT = TREE_SPRITE_BASE_HEIGHT;
// --- Constants for Tree Stump Hitbox ---
const TREE_STUMP_COLLISION_WIDTH = TREE_SPRITE_BASE_WIDTH * 0.5; 
const TREE_STUMP_COLLISION_HEIGHT = TREE_SPRITE_BASE_HEIGHT * 0.15; // Reduced from 0.20

const SAFE_SPAWN_POSITION = { x: 100, y: 320 }; // Define a safe spawn position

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
    playerPosition // Needed for minimap/debug
  } = useGame();
  
  const [isMemoryGameOpen, setIsMemoryGameOpen] = useState(false);
  const [isRythmGameOpen, setIsRythmGameOpen] = useState(false);
  const [isWhackABfGameOpen, setIsWhackABfGameOpen] = useState(false);
  const [currentGameBoothId, setCurrentGameBoothId] = useState<string | null>(null);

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
    // Flowers (now from placedFlowers state) - REMOVED FROM COLLIDABLE OBJECTS
    // ...placedFlowers.map(flower => ({
    //   x: flower.position.x,
    //   y: flower.position.y,
    //   width: FLOWER_RENDER_WIDTH, // Use render width for collision
    //   height: FLOWER_RENDER_HEIGHT, // Use render height for collision
    // })),
  ], [placedJunimos, junimosFound, placedTrees, placedFlowers]); // booths are static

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

  // --- Dynamic Element Placement Logic (Junimos, Trees, Flowers) ---
  useEffect(() => {
    const staticObstacles = [
      ...Object.values(booths).map(b => ({ ...b.position, width: BOOTH_WIDTH, height: BOOTH_HEIGHT })),
      ...pathSegments.map(p => ({ ...p.rect })),
      ...newDecorations.map(d => ({ ...d.position, width: d.width, height: d.height }))
    ];

    const tempPlacedTrees: PlacedTree[] = [];
    const tempPlacedFlowers: PlacedFlower[] = [];
    const tempPlacedJunimos: PlacedJunimo[] = []; // Moved Junimo declaration earlier
    const maxAttempts = 150;

    // --- Helper to check collision with all existing temp items ---
    // (This helper is generic, specific loops below are clearer for distinct item types)
    // const checkCollisionWithTempItems = (rect: { x: number, y: number, width: number, height: number }, items: Array<{position: Position, width: number, height: number}>) => {
    //   for (const item of items) {
    //     if (checkCollision(rect, { x: item.position.x, y: item.position.y, width: item.width, height: item.height })) {
    //       return true;
    //     }
    //   }
    //   return false;
    // };
    
    // 1. Place Trees
    for (let i = 0; i < NUM_TREES; i++) {
      let placed = false;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const potentialX = Math.random() * (worldSize.width - TREE_WIDTH);
        const potentialY = Math.random() * (worldSize.height - TREE_HEIGHT);
        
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
          if (checkCollision(treeStumpRect, obs)) { // Check stump against static
            collision = true;
            break;
          }
        }
        if (!collision) {
          for (const placedTree of tempPlacedTrees) {
            const newTreeFullRect = { x: potentialX, y: potentialY, width: TREE_WIDTH, height: TREE_HEIGHT };
            const placedTreeFullRect = {
              x: placedTree.position.x,
              y: placedTree.position.y,
              width: placedTree.width, 
              height: placedTree.height 
            };
            if (checkCollision(newTreeFullRect, placedTreeFullRect)) { // Check full sprite against other full sprites for spacing
              collision = true;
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
            animationDelay: `${Math.random() * -2}s`, // Store random delay (0 to -2s)
          });
          placed = true;
          break;
        }
      }
      if (!placed) console.warn(`Could not place tree ${i}`);
    }
    // setPlacedTrees(tempPlacedTrees); // Set state after all placements
    console.log(`Placed ${tempPlacedTrees.length} trees`);

    // 2. Place Flowers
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
        if (!collision) { // Check against placed Trees' stumps
          for (const placedTree of tempPlacedTrees) {
            const treeStumpCollider = {
              x: placedTree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
              y: placedTree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
              width: TREE_STUMP_COLLISION_WIDTH,
              height: TREE_STUMP_COLLISION_HEIGHT
            };
            if (checkCollision(flowerRect, treeStumpCollider)) {
              collision = true;
              break;
            }
          }
        }
        // No flower-flower collision as per previous request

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
            animationDelay: `${Math.random() * -1.5}s`, // Store random delay (0 to -1.5s)
          });
          placed = true;
          break;
        }
      }
      if (!placed) console.warn(`Could not place flower ${i}`);
    }
    // setPlacedFlowers(tempPlacedFlowers); // Set state after all placements
    console.log(`Placed ${tempPlacedFlowers.length} flowers`);
    
    // 3. Place Junimos (Moved to be after trees and flowers are determined)
    junimoDefinitions.forEach(junimoDef => {
      let placed = false;
      for (let i = 0; i < maxAttempts; i++) { // Loop for attempts, not for junimoDefinitions index
        const potentialX = Math.random() * (worldSize.width - JUNIMO_WIDTH);
        const potentialY = Math.random() * (worldSize.height - JUNIMO_HEIGHT);
        const junimoRect = { x: potentialX, y: potentialY, width: JUNIMO_WIDTH, height: JUNIMO_HEIGHT };

        let collision = false;
        // Check against static obstacles
        for (const obs of staticObstacles) {
          if (checkCollision(junimoRect, obs)) {
            collision = true;
            break;
          }
        }
        // Check against already temp placed Trees (stumps)
        if (!collision) {
          for (const placedTree of tempPlacedTrees) {
            const treeStumpCollider = {
              x: placedTree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
              y: placedTree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
              width: TREE_STUMP_COLLISION_WIDTH,
              height: TREE_STUMP_COLLISION_HEIGHT
            };
            if (checkCollision(junimoRect, treeStumpCollider)) {
              collision = true;
              break;
            }
          }
        }
        // Check against already temp placed Flowers
        if (!collision) {
          for (const placedFlower of tempPlacedFlowers) {
            const flowerCollider = { 
                x: placedFlower.position.x, 
                y: placedFlower.position.y, 
                width: FLOWER_RENDER_WIDTH, // Using render width for check
                height: FLOWER_RENDER_HEIGHT // Using render height for check
            };
            if (checkCollision(junimoRect, flowerCollider)) {
              collision = true;
              break;
            }
          }
        }
        // Check against already temp placed Junimos
        if (!collision) {
          for (const placedJunimo of tempPlacedJunimos) { // Check against other junimos in the temp array
            if (checkCollision(junimoRect, {x: placedJunimo.position.x, y: placedJunimo.position.y, width: placedJunimo.width, height: placedJunimo.height})) {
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
          break; // Break from attempts for this junimoDef
        }
      }
      if (!placed) console.warn(`Could not place junimo ${junimoDef.id}`);
    });
    // setPlacedJunimos(tempPlacedJunimos); // Set state after all placements

    // Set all states once after all temporary arrays are populated
    setPlacedTrees(tempPlacedTrees);
    setPlacedFlowers(tempPlacedFlowers);
    setPlacedJunimos(tempPlacedJunimos);

    // Check initial player position after all elements are conceptually placed
    const finalCollidableObjectsForSpawnCheck = [ // Rebuild a temporary collidable list for spawn check
      ...Object.values(booths).map(booth => ({
        x: booth.position.x, y: booth.position.y, width: BOOTH_WIDTH, height: BOOTH_HEIGHT,
      })),
      ...Object.values(booths).map(booth => ({
        x: booth.position.x + 7, y: booth.position.y - 80, width: NPC_WIDTH, height: NPC_HEIGHT,
      })),
      ...tempPlacedJunimos // Use temp arrays as state won't be updated yet
        .filter(junimo => !junimosFound.includes(junimo.id)) // Though junimosFound will be empty initially
        .map(junimo => ({ x: junimo.position.x, y: junimo.position.y, width: junimo.width, height: junimo.height })),
      ...tempPlacedTrees.map(tree => ({
        x: tree.position.x + (TREE_SPRITE_BASE_WIDTH - TREE_STUMP_COLLISION_WIDTH) / 2,
        y: tree.position.y + (TREE_SPRITE_BASE_HEIGHT - TREE_STUMP_COLLISION_HEIGHT) - 10,
        width: TREE_STUMP_COLLISION_WIDTH, height: TREE_STUMP_COLLISION_HEIGHT,
      })),
      // Flowers are not collidable by player, so not needed for spawn check against player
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
  }, [worldSize.width, worldSize.height, AVATAR_WIDTH, AVATAR_HEIGHT, setPlayerPosition, junimosFound]); // junimosFound added as it's used in spawn check logic (though minor here)

  // --- Collision Detection Helper ---
  const checkCollision = (rect1: { x: number, y: number, width: number, height: number }, rect2: { x: number, y: number, width: number, height: number }): boolean => {
    return (
      rect1.x < rect2.x + rect2.width &&
      rect1.x + rect1.width > rect2.x &&
      rect1.y < rect2.y + rect2.height &&
      rect1.y + rect1.height > rect2.y
    );
  };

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
      // --- Add check: Ignore movement if a game modal is open ---
      if (isMemoryGameOpen || isRythmGameOpen || isWhackABfGameOpen) {
        return;
      }
      // --- End check ---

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
      // --- Add check: Ignore movement if a game modal is open ---
      if (isMemoryGameOpen || isRythmGameOpen || isWhackABfGameOpen) {
        return;
      }
      // --- End check ---
      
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
  }, [setDirection, setIsMoving, movePlayer, isMemoryGameOpen, isRythmGameOpen, isWhackABfGameOpen]); // Add game open states to dependencies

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
  const handleJunimoClick = useCallback((junimoId: string) => {
    addFoundJunimo(junimoId);
  }, [addFoundJunimo]);

  // Create path elements from game data, memoized to prevent re-calculation on every render
  const pathElements = useMemo(() => {
    return pathSegments.map((segment) => {
      if (!segment.rect) return null;

      let selectedTexture: string;
      let selectedBackgroundSize = '6px 6px'; // Default
      // For consistent random choice per segment, seed or use segment id if possible
      // Using segment.id (if unique and numeric) or index for pseudo-randomness that's stable
      // For simplicity now, just random but memoized will fix flickering.
      const textureVariations = segment.type === 'gravel' ? gravelPathTextures :
                              segment.type === 'stone'  ? stonePathTextures :
                              dirtPathTextures;
      const randomIndex = Math.floor(Math.random() * textureVariations.length);
      selectedTexture = textureVariations[randomIndex];

      // Adjust background size for specific complex textures if needed by checking index/texture content
      if (segment.type === 'gravel' && randomIndex === 1) { // Example: Gravel var 2
        selectedBackgroundSize = pathTextureBackgroundSizes[1];
      } else if (segment.type === 'stone' && randomIndex === 1) { // Example: Stone var 2 (cobblestone)
        selectedBackgroundSize = pathTextureBackgroundSizes[4];
      } else if (segment.type === 'stone' && randomIndex === 2) { // Example: Stone var 3 (cracked)
        selectedBackgroundSize = pathTextureBackgroundSizes[5];
      } else {
        selectedBackgroundSize = pathTextureBackgroundSizes[0]; // Default 6px 6px
      }

      return (
        <div
          key={segment.id}
          style={{
            position: 'absolute',
            top: `${segment.rect.y}px`,
            left: `${segment.rect.x}px`,
            width: `${segment.rect.width}px`,
            height: `${segment.rect.height}px`,
            backgroundImage: selectedTexture,
            backgroundSize: selectedBackgroundSize,
            backgroundRepeat: 'repeat',
            zIndex: 1,
          }}
        />
      );
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathSegments]); // Dependencies for useMemo - texture arrays are now stable module-level constants
  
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
  }), [newDecorations]);

  // --- Mini Game Handling ---
  const handleOpenMiniGame = useCallback((boothId: string) => {
    const booth = booths[boothId as keyof typeof booths]; // Added type assertion for safety
    if (!booth) {
      console.error(`Booth with id ${boothId} not found.`);
      return;
    }
    if (booth.miniGameType === 'MemoryGame') { 
      setIsMemoryGameOpen(true);
    } else if (booth.miniGameType === 'RythmGame') {
      setIsRythmGameOpen(true);
    } else if (booth.miniGameType === 'whackABF') {
      setIsWhackABfGameOpen(true);
    } else {
      console.log(`No mini-game configured for booth: ${booth.name}`);
    }
    setCurrentGameBoothId(boothId);
  }, [setIsMemoryGameOpen, setIsRythmGameOpen, setIsWhackABfGameOpen, setCurrentGameBoothId]);

  const handleCloseMiniGame = useCallback(() => {
    setIsMemoryGameOpen(false);
    setIsRythmGameOpen(false);
    setIsWhackABfGameOpen(false);
    setCurrentGameBoothId(null);
  }, [setIsMemoryGameOpen, setIsRythmGameOpen, setIsWhackABfGameOpen, setCurrentGameBoothId]);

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
  )), [booths, handleOpenMiniGame]);

  // Create NPC elements from the game data
  const npcElements = useMemo(() => Object.values(booths).map((booth) => {
    const npcData = characters[booth.characterId];
    if (!npcData) return null; 

    const playerFeetY = playerPosition.y + AVATAR_HEIGHT;
    const npcBaseY = (booth.position.y - 80) + NPC_HEIGHT; 
    
    // If player's feet are above or at the NPC's base, player is behind it, so NPC is in front.
    const dynamicZIndex = playerFeetY <= npcBaseY ? 6 : 4;

    return (
      <NPC 
        key={`npc-${booth.id}`}
        characterId={booth.characterId}
        position={{
          x: booth.position.x,
          y: booth.position.y - 80, 
        }}
        styleProps={{ zIndex: dynamicZIndex }} // Pass zIndex as a prop to NPC
        onInteract={() => {
          console.log(`NPC ${characters[booth.characterId]?.name} says: "..."`);
        }}
      />
    );
  }), [booths, playerPosition.y, AVATAR_HEIGHT]); // Added playerPosition.y and AVATAR_HEIGHT to dependencies

  // Create Junimo elements from placedJunimos state
  const junimoElements = useMemo(() => placedJunimos
    .filter(junimo => !junimosFound.includes(junimo.id))
    .map((junimo) => (
      <img
        key={junimo.id}
        src={process.env.PUBLIC_URL + junimo.image}
        alt={`Junimo ${junimo.id}`}
        onClick={() => handleJunimoClick(junimo.id)}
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
    )), [placedJunimos, junimosFound, handleJunimoClick]);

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
  const boothIndicators = useMemo(() => Object.values(booths).map((booth) => (
    <div
      key={`minimap-${booth.id}`}
      style={{
        position: 'absolute',
        top: `${booth.position.y * minimapScale}px`,
        left: `${booth.position.x * minimapScale}px`,
        width: '4px',
        height: '4px',
        backgroundColor: '#8B4513',
        transform: 'translate(-50%, -50%)',
      }}
    />
  )), [booths]);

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
          {/* Booth indicators */}
          {boothIndicators}
          
          {/* Viewport indicator */}
          <div style={viewportIndicatorStyle}></div>
          
          {/* Player indicator */}
          <div style={playerIndicatorStyle}></div>
        </div>
      </div>
      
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
      
      {/* Debug info */}
      <div style={{ position: 'absolute', top: '10px', left: '10px', color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: '5px', zIndex: 100 }}>
        Position: x={playerPosition.x.toFixed(0)}, y={playerPosition.y.toFixed(0)}
        <br />
        Camera: x={cameraPosition.x.toFixed(0)}, y={cameraPosition.y.toFixed(0)}
        <br />
        Junimos Found: {junimosFound.length}/{junimoDefinitions.length} {/* Use junimoDefinitions for total count */}
      </div>
      
      {/* Controls help */}
      <div style={{ position: 'absolute', top: '10px', right: '10px', color: 'white', backgroundColor: 'rgba(0,0,0,0.5)', padding: '5px', zIndex: 100 }}>
        Controls: WASD or Arrow Keys to move
      </div>

      {/* Add some CSS animations */}
      <style>
        {`
          @keyframes bounce {
            from { transform: translateY(0); }
            to { transform: translateY(-5px); }
          }
          
          @keyframes pulse {
            from { transform: translateX(-50%) scale(0.8); }
            to { transform: translateX(-50%) scale(1.2); }
          }

          @keyframes treeSway { /* Added tree sway animation */
            from { transform: rotate(-1deg) translateX(-1px); }
            to { transform: rotate(1deg) translateX(1px); }
          }

          @keyframes flowerSway { /* Added flower sway animation */
            from { transform: rotate(-2deg); }
            to { transform: rotate(2deg); }
          }
        `}
      </style>
    </div>
  );
};

export default Fairground; 