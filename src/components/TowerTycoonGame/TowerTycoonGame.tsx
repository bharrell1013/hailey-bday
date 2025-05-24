import React, { useState, useEffect, useCallback, useRef } from 'react';
import './TowerTycoonGame.css';
import { Enemy, Tower, PlayerState, GameWave } from './types';
import { useGame } from '../../contexts/GameContext';

// --- Game Configuration - Modify these to change game balance/rules ---
const GAME_WIDTH = 600;
const GAME_HEIGHT = 400;
const INITIAL_CURRENCY = 150;
const INITIAL_LIVES = 100; // Increased initial lives for easier testing
const ENEMY_SIZE = 20;
const TOWER_SIZE = 30;
const PATH_STROKE_WIDTH = 10; // Main path thickness
const PATH_NO_BUILD_ZONE_WIDTH = TOWER_SIZE + PATH_STROKE_WIDTH; // Total width of no-build zone around path center
const PROJECTILE_RADIUS = 5; // Added projectile radius

// Define the path for enemies (array of {x, y} coordinates)
// (0,0) is top-left of the game area.
const ENEMY_PATH: { x: number; y: number }[] = [
  { x: 0, y: 50 },          // Start
  { x: 400, y: 50 },
  { x: 400, y: 250 },
  { x: 100, y: 250 },
  { x: 100, y: GAME_HEIGHT - 50 }, // Adjusted to give more space from bottom edge
  { x: GAME_WIDTH + ENEMY_SIZE, y: GAME_HEIGHT - 50 } 
];

// Define Tower Types - Add more types or modify existing ones here
const TOWER_TYPES = {
  housecat: {
    cost: 50,
    damage: 10,
    range: 100, // pixels
    attackSpeed: 1000, // ms per attack (1 attack per second)
    color: '#FF8C69', // Salmon/orange cat color
    projectileColor: '#FFB347', // Peach paw swipe
    displayName: "House Cat"
  },
  siameseCat: {
    cost: 75,
    damage: 8,
    range: 140,
    attackSpeed: 1200,
    color: '#D2B48C', // Tan/cream color
    projectileColor: '#F5DEB3', // Wheat colored pounce
    displayName: "Siamese Cat"
  },
};

// Define Enemy Types - Add more types or modify existing ones here
const ENEMY_TYPES = {
  fieldMouse: {
    health: 50,
    speed: 1, // Adjusted speed for easier observation during testing
    reward: 15, // Increased from 5 to 15
    color: '#8B4513' // Saddle brown
  },
  fatRat: {
    health: 150,
    speed: 0.5, // Adjusted speed
    reward: 25, // Increased from 10 to 25
    color: '#696969' // Dim gray
  },
  speedyMouse: {
    health: 30,
    speed: 1.8, // Fast but weak
    reward: 20, // Increased from 8 to 20
    color: '#A0522D' // Sienna brown
  },
};

// Define Game Waves - Add more waves or modify enemy compositions
const GAME_WAVES: GameWave[] = [
  { waveNumber: 1, enemies: [{ type: 'fieldMouse', count: 3, spawnDelay: 1500 }] }, // Easy start
  { waveNumber: 2, enemies: [{ type: 'fieldMouse', count: 5, spawnDelay: 1200 }] }, // More mice
  { waveNumber: 3, enemies: [{ type: 'fieldMouse', count: 6, spawnDelay: 1000 }, { type: 'fatRat', count: 2, spawnDelay: 2000 }] }, // Increased counts
  { waveNumber: 4, enemies: [{ type: 'speedyMouse', count: 6, spawnDelay: 700 }, { type: 'fieldMouse', count: 4, spawnDelay: 1000 }, { type: 'fatRat', count: 1, spawnDelay: 2500 }] }, // Mixed challenge
  { waveNumber: 5, enemies: [{ type: 'fatRat', count: 3, spawnDelay: 1800 }, { type: 'speedyMouse', count: 5, spawnDelay: 500 }, { type: 'fieldMouse', count: 4, spawnDelay: 900 }] }, // Final challenge
];
// --- End Game Configuration ---

interface TowerTycoonGameProps {
  boothId: string;
  onClose: () => void;
}

const TowerTycoonGame: React.FC<TowerTycoonGameProps> = ({ boothId, onClose }) => {
  const { updateBoothState } = useGame();

  const [playerState, setPlayerState] = useState<PlayerState>({ currency: INITIAL_CURRENCY, lives: INITIAL_LIVES });
  const [towers, setTowers] = useState<Tower[]>([]);
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [projectiles, setProjectiles] = useState<{id: string, x: number, y: number, targetX: number, targetY: number, color: string, towerDamage: number}[]>([]);
  const [currentWaveNumber, setCurrentWaveNumber] = useState(0);
  const [gameActive, setGameActive] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [placingTowerType, setPlacingTowerType] = useState<string | null>(null);
  const [victory, setVictory] = useState(false);
  const [spawnedEnemiesCount, setSpawnedEnemiesCount] = useState(0); // Track spawned enemies for current wave
  const [totalEnemiesThisWave, setTotalEnemiesThisWave] = useState(0); // Total to spawn for current wave

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const gameTickIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const waveSpawnTimeoutRefs = useRef<NodeJS.Timeout[]>([]); // Array for multiple spawn timeouts

  const gameActiveRef = useRef(gameActive);
  useEffect(() => {
    gameActiveRef.current = gameActive;
  }, [gameActive]);

  // Refs for state values that need to be accessed in the game loop
  const enemiesRef = useRef(enemies);
  useEffect(() => {
    enemiesRef.current = enemies;
  }, [enemies]);

  const towersRef = useRef(towers);
  useEffect(() => {
    towersRef.current = towers;
  }, [towers]);

  const projectilesRef = useRef(projectiles);
  useEffect(() => {
    projectilesRef.current = projectiles;
  }, [projectiles]);

  const spawnedEnemiesCountRef = useRef(spawnedEnemiesCount);
  useEffect(() => {
    spawnedEnemiesCountRef.current = spawnedEnemiesCount;
  }, [spawnedEnemiesCount]);

  const totalEnemiesThisWaveRef = useRef(totalEnemiesThisWave);
  useEffect(() => {
    totalEnemiesThisWaveRef.current = totalEnemiesThisWave;
  }, [totalEnemiesThisWave]);

  // Effect for component unmount cleanup
  useEffect(() => {
    return () => {
      console.log('[TowerTycoonGame] Unmounting. Clearing all timeouts.');
      waveSpawnTimeoutRefs.current.forEach(clearTimeout);
      waveSpawnTimeoutRefs.current = [];
      if (gameTickIntervalRef.current) {
        clearInterval(gameTickIntervalRef.current);
        gameTickIntervalRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array means this runs only on mount and unmount

  useEffect(() => {
    console.log('[GameLoop] useEffect triggered. gameActive:', gameActiveRef.current, 'gameOver:', gameOver, 'victory:', victory, 'currentWaveNumber:', currentWaveNumber);
    if (gameActiveRef.current && !gameOver && !victory) {
      console.log('[GameLoop] Starting interval.');
      gameTickIntervalRef.current = setInterval(() => {
        // Calculate enemy movements first for this tick
        const baseEnemiesForTick = enemiesRef.current; // Enemies at the start of this tick's processing
        let movedEnemiesThisTick = calculateAndApplyEnemyMovement(baseEnemiesForTick);
        // setEnemies(movedEnemiesThisTick); // State update will happen after collision results

        // Towers attack based on these calculated current-tick enemy positions
        const newlyFiredProjectiles = towersAttack(movedEnemiesThisTick); 
        
        let projectilesToProcessThisTick = [...projectilesRef.current, ...newlyFiredProjectiles];
        
        projectilesToProcessThisTick = updateProjectilesLogic(projectilesToProcessThisTick);
        
        // Perform collision detection and get updated lists and currency
        const collisionResults = checkProjectileCollisions(
          movedEnemiesThisTick,
          projectilesToProcessThisTick
        );

        setEnemies(collisionResults.updatedEnemies);
        setProjectiles(collisionResults.remainingProjectiles);
        if (collisionResults.currencyEarned > 0) {
          setPlayerState(ps => ({ ...ps, currency: ps.currency + collisionResults.currencyEarned }));
        }
        
        cleanupAndCheckWinCondition(collisionResults.updatedEnemies); // Pass the most recent enemy state
      }, 50);
    } else {
      if (gameTickIntervalRef.current) {
        console.log('[GameLoop] Clearing interval because game not active/over/won.');
        clearInterval(gameTickIntervalRef.current);
        gameTickIntervalRef.current = null;
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameActive, gameOver, victory]);

  // Effect to call updateBoothState when victory is achieved
  useEffect(() => {
    if (victory) {
      console.log(`[TowerTycoonGame] Victory for booth ${boothId}! Marking as played.`);
      updateBoothState(boothId, { gamePlayed: true });
    }
  }, [victory, boothId, updateBoothState]);

 const startWaveLogic = useCallback(() => {
    // currentWaveNumber is the 0-indexed wave we are trying to start
    console.log('[startWaveLogic] Called. Attempting to start wave index:', currentWaveNumber, 'Total Waves:', GAME_WAVES.length);
    if (currentWaveNumber >= GAME_WAVES.length) {
      console.log('[startWaveLogic] All waves should have been cleared. Setting victory.');
      setVictory(true);
      setGameActive(false);
      gameActiveRef.current = false;
      return;
    }
    
    const wave = GAME_WAVES[currentWaveNumber];
    if (!wave) {
      console.error('[startWaveLogic] Error: Could not find wave data for wave index:', currentWaveNumber);
      setGameActive(false);
      gameActiveRef.current = false;
      // Potentially set gameOver or an error state here
      return;
    }
    console.log('[startWaveLogic] Starting wave object:', wave);
    
    setEnemies([]); 
    setProjectiles([]);
    setSpawnedEnemiesCount(0); // Reset for the new wave
    const totalForWave = wave.enemies.reduce((acc, group) => acc + group.count, 0);
    setTotalEnemiesThisWave(totalForWave);
    console.log(`[startWaveLogic] Total enemies for wave ${currentWaveNumber + 1}: ${totalForWave}`);

    // Important: Set game to active *before* scheduling spawns
    setGameActive(true); 
    gameActiveRef.current = true; 
    setGameOver(false); // Reset game over if a new wave is starting
    // setVictory(false); // Victory should only be set once, at the very end.

    let cumulativeDelay = 0;
    waveSpawnTimeoutRefs.current.forEach(clearTimeout); 
    waveSpawnTimeoutRefs.current = [];

    console.log(`[startWaveLogic] Scheduling ${totalForWave} enemies for wave ${currentWaveNumber + 1}. gameActiveRef.current should be true:`, gameActiveRef.current);

    wave.enemies.forEach(enemyGroup => {
      for (let i = 0; i < enemyGroup.count; i++) {
        const timeoutId = setTimeout(() => {
          // CRITICAL: Check gameActiveRef *inside* the timeout callback
          const waveForLog = currentWaveNumber + 1; // Capture for log
          const gameStillActive = gameActiveRef.current;
          const isGameOver = gameOver;
          const isVictory = victory;
          console.log(`[Timeout CB Wave ${waveForLog}, Enemy Index ${i}] Fired. gameActiveRef: ${gameStillActive}, gameOver: ${isGameOver}, victory: ${isVictory}`);

          if (gameStillActive && !isGameOver && !isVictory) {
            console.log(`[Spawning Wave ${waveForLog}, Enemy Index ${i}] Spawning ${enemyGroup.type}.`);
            spawnEnemy(enemyGroup.type, waveForLog);
            setSpawnedEnemiesCount(prev => {
              console.log(`[Spawning Wave ${waveForLog}, Enemy Index ${i}] Incremented spawnedEnemiesCount from ${prev} to ${prev + 1}`)
              return prev + 1
            });
          } else {
            console.log(`[Spawning Wave ${waveForLog}, Enemy Index ${i}] Skipped spawn for ${enemyGroup.type}. Conditions: gameActiveRef: ${gameStillActive}, gameOver: ${isGameOver}, victory: ${isVictory}`);
          }
        }, cumulativeDelay + (i * (enemyGroup.spawnDelay || 1000)) + (i * 20)); // Added small incremental delay i*20ms
        waveSpawnTimeoutRefs.current.push(timeoutId);
      }
      // This cumulativeDelay calculation might need adjustment if enemy groups are meant to spawn sequentially *after* the previous group finishes
      // For now, it assumes groups can start spawning in parallel with offset start times.
      cumulativeDelay += enemyGroup.count * (enemyGroup.spawnDelay || 1000); 
    });
    
    // DO NOT increment currentWaveNumber here. It's incremented when a wave is successfully cleared.
    console.log(`[startWaveLogic] Finished setting up wave ${currentWaveNumber + 1}. Game active: ${gameActiveRef.current}`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWaveNumber, gameOver, victory]); // Added gameOver and victory as dependencies to ensure fresh checks

  const handleStartNextWave = () => {
      console.log('[handleStartNextWave] Clicked. gameActiveRef.current:', gameActiveRef.current, 'currentWaveNumber (0-indexed):', currentWaveNumber, 'gameOver:', gameOver, 'victory:', victory);
      if (!gameActiveRef.current && !gameOver && !victory) {
        // If the game isn't active, and it's not game over or victory, then we can start the wave.
        // This implies either the first wave, or a subsequent wave after the previous one was cleared (which sets gameActive to false).
        startWaveLogic();
      } else if (gameOver || victory) {
        console.log('[handleStartNextWave] Game is over or victory achieved. Resetting to try again.');
        resetGame(true); // Full reset if game over or won
      } else {
        console.log('[handleStartNextWave] Game is already active or conditions not met for starting/resetting.');
      }
  };

  const spawnEnemy = (type: string, waveNumForLog?: number) => {
    console.log(`[spawnEnemy Wave ${waveNumForLog || 'N/A'}] Called for type: ${type}`);
    const enemyTypeDetails = ENEMY_TYPES[type as keyof typeof ENEMY_TYPES];
    if (!enemyTypeDetails) {
        console.error(`[spawnEnemy] Unknown enemy type: ${type}`);
        return;
    }
    const newEnemy: Enemy = {
      id: `enemy-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: type,
      health: enemyTypeDetails.health,
      maxHealth: enemyTypeDetails.health,
      speed: enemyTypeDetails.speed,
      position: { ...ENEMY_PATH[0] }, 
      pathIndex: 0,
      reward: enemyTypeDetails.reward,
    };
    setEnemies(prev => {
        console.log(`[spawnEnemy Wave ${waveNumForLog || 'N/A'}] Adding new enemy. Prev count: ${prev.length}`);
        return [...prev, newEnemy];
    });
  };

  // New function to calculate enemy movements without setting state directly
  // This will be used to get enemy positions for targeting within the same tick.
  const calculateAndApplyEnemyMovement = (currentEnemies: Enemy[]): Enemy[] => {
    if (!gameActiveRef.current) return currentEnemies;
    return currentEnemies.map(enemy => {
      if (enemy.pathIndex >= ENEMY_PATH.length - 1) return enemy;
      const targetPoint = ENEMY_PATH[enemy.pathIndex + 1];
      const dx = targetPoint.x - enemy.position.x;
      const dy = targetPoint.y - enemy.position.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < enemy.speed) {
        return { ...enemy, position: { ...targetPoint }, pathIndex: enemy.pathIndex + 1 };
      } else {
        const moveX = (dx / distance) * enemy.speed;
        const moveY = (dy / distance) * enemy.speed;
        return { ...enemy, position: { x: enemy.position.x + moveX, y: enemy.position.y + moveY } };
      }
    });
  };

  const towersAttack = (targetableEnemies: Enemy[]): typeof projectiles => {
    if (!gameActiveRef.current) return [];
    
    const newProjectilesCreatedThisTick: typeof projectiles = [];

    towersRef.current.forEach(tower => {
      const towerTypeDetails = TOWER_TYPES[tower.type as keyof typeof TOWER_TYPES];
      if (!towerTypeDetails) return;
      if (tower.lastAttackTime && (Date.now() - tower.lastAttackTime < towerTypeDetails.attackSpeed)) return;

      let bestTarget: Enemy | null = null;
      let maxProgress = -1;

      targetableEnemies.forEach(enemy => { // Use passed targetableEnemies
        if (enemy.health <= 0) return;
        const dx = enemy.position.x - tower.x;
        const dy = enemy.position.y - tower.y;
        const distanceToTower = Math.sqrt(dx * dx + dy * dy);

        if (distanceToTower <= towerTypeDetails.range) {
          let progress = enemy.pathIndex;
          if (enemy.pathIndex < ENEMY_PATH.length - 1) {
            const nextWaypoint = ENEMY_PATH[enemy.pathIndex + 1];
            const currentWaypoint = ENEMY_PATH[enemy.pathIndex];
            const segDx = nextWaypoint.x - currentWaypoint.x;
            const segDy = nextWaypoint.y - currentWaypoint.y;
            const segLen = Math.sqrt(segDx * segDx + segDy * segDy);
            if (segLen > 0) {
              const enemyToNextDx = nextWaypoint.x - enemy.position.x;
              const enemyToNextDy = nextWaypoint.y - enemy.position.y;
              const distToNext = Math.sqrt(enemyToNextDx * enemyToNextDx + enemyToNextDy * enemyToNextDy);
              progress += (1 - (distToNext / segLen));
            }
          }

          if (progress > maxProgress) {
            maxProgress = progress;
            bestTarget = enemy;
          }
        }
      });

      if (bestTarget) {
        newProjectilesCreatedThisTick.push({
          id: `proj-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          x: tower.x + TOWER_SIZE / 2,
          y: tower.y + TOWER_SIZE / 2,
          targetX: bestTarget.position.x + ENEMY_SIZE / 2,
          targetY: bestTarget.position.y + ENEMY_SIZE / 2,
          color: towerTypeDetails.projectileColor,
          towerDamage: towerTypeDetails.damage
        });
        // Update tower's lastAttackTime in state
        setTowers(prevTowers => prevTowers.map(t => t.id === tower.id ? { ...t, lastAttackTime: Date.now(), targetId: bestTarget!.id } : t));
      }
    });
    return newProjectilesCreatedThisTick;
  };

  const updateProjectilesLogic = (projectilesToUpdate: typeof projectiles): typeof projectiles => {
    if (!gameActiveRef.current) return projectilesToUpdate; // Return unchanged if game not active

    return projectilesToUpdate.map(p => {
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const speed = 8; // Projectile speed

      let newX = p.x;
      let newY = p.y;

      if (dist < speed) {
        newX = p.targetX;
        newY = p.targetY;
      } else {
        newX = p.x + (dx / dist) * speed;
        newY = p.y + (dy / dist) * speed;
      }

      const projectileRadiusBuffer = 5; 
      if (
        newX < -projectileRadiusBuffer ||
        newX > GAME_WIDTH + projectileRadiusBuffer ||
        newY < -projectileRadiusBuffer ||
        newY > GAME_HEIGHT + projectileRadiusBuffer
      ) {
        return null; 
      }

      return {
        ...p,
        x: newX,
        y: newY,
      };
    }).filter(p => p !== null) as typeof projectiles;
  };

  const checkProjectileCollisions = (
    currentEnemies: Enemy[],
    currentProjectiles: typeof projectiles
  ): { updatedEnemies: Enemy[], remainingProjectiles: typeof projectiles, currencyEarned: number } => {
    if (!gameActiveRef.current) {
      return { updatedEnemies: currentEnemies, remainingProjectiles: currentProjectiles, currencyEarned: 0 };
    }
    
    let newCurrencyEarned = 0;
    const projectilesThatHit = new Set<string>();
    const enemiesProcessed = [...currentEnemies]; // Create a mutable copy

    const finalEnemies = enemiesProcessed.map(enemy => {
      if (enemy.health <= 0) return enemy; // Already defeated or null from previous step (though should be filtered)

      let newHealth = enemy.health;
      let wasHitThisTick = false;

      currentProjectiles.forEach(projectile => {
        if (projectilesThatHit.has(projectile.id)) return;

        const projCenterX = projectile.x;
        const projCenterY = projectile.y;
        const enemyCenterX = enemy.position.x + ENEMY_SIZE / 2;
        const enemyCenterY = enemy.position.y + ENEMY_SIZE / 2;
        const dist = Math.sqrt(Math.pow(projCenterX - enemyCenterX, 2) + Math.pow(projCenterY - enemyCenterY, 2));

        if (dist < (ENEMY_SIZE / 2) + PROJECTILE_RADIUS) {
          newHealth -= projectile.towerDamage;
          projectilesThatHit.add(projectile.id);
          wasHitThisTick = true;

          if (newHealth <= 0) {
            newCurrencyEarned += enemy.reward;
          }
        }
      });

      if (wasHitThisTick) {
        return newHealth > 0 ? { ...enemy, health: newHealth } : null;
      }
      return enemy;
    }).filter(e => e !== null) as Enemy[];


    return {
      updatedEnemies: finalEnemies,
      remainingProjectiles: currentProjectiles.filter(p => !projectilesThatHit.has(p.id)),
      currencyEarned: newCurrencyEarned
    };
  };

  const cleanupAndCheckWinCondition = (currentTickEnemies: Enemy[]) => {
    // 1. Remove enemies that reached the end and deduct lives
    // Operates on currentTickEnemies directly, then sets state once.
    let livesLostThisTick = 0;
    const enemiesAfterCleanup = currentTickEnemies.filter(enemy => {
      if (enemy.pathIndex >= ENEMY_PATH.length - 1) {
        console.log(`[cleanup] Enemy ${enemy.id} reached the end. Health: ${enemy.health}`);
        livesLostThisTick += (enemy.health > 0 ? enemy.health : 1); // Deduct remaining health, or at least 1
        return false; // Remove enemy
      }
      return true;
    });

    if (livesLostThisTick > 0) {
      setPlayerState(currentPlayerState => {
        const newLives = Math.max(0, currentPlayerState.lives - livesLostThisTick);
        if (newLives <= 0 && !gameOver) { 
          console.log("[cleanup] Player lives reached 0. Game Over.");
          setGameOver(true); 
        }
        return { ...currentPlayerState, lives: newLives };
      });
    }
  
    // 2. Check for wave clear / victory condition using enemiesAfterCleanup
    if (gameActiveRef.current && !gameOver && !victory) {
      console.log(`[Cleanup Check] Wave: ${currentWaveNumber + 1}, Enemies Left: ${enemiesAfterCleanup.length}, Spawned: ${spawnedEnemiesCountRef.current}, Total Planned: ${totalEnemiesThisWaveRef.current}, GameActive: ${gameActiveRef.current}`);
      if (enemiesAfterCleanup.length === 0 && spawnedEnemiesCountRef.current >= totalEnemiesThisWaveRef.current && totalEnemiesThisWaveRef.current > 0) {
        console.log(`[cleanup] Wave ${currentWaveNumber + 1} cleared. spawned: ${spawnedEnemiesCountRef.current}, totalForWave: ${totalEnemiesThisWaveRef.current}. Pausing game.`);
        setGameActive(false); 
        gameActiveRef.current = false; 
        
        waveSpawnTimeoutRefs.current.forEach(clearTimeout); 
        waveSpawnTimeoutRefs.current = [];

        const nextWaveIndex = currentWaveNumber + 1;
        if (nextWaveIndex >= GAME_WAVES.length) {
          console.log("[cleanup] All waves cleared! Victory!");
          setVictory(true);
        } else {
          console.log(`[cleanup] Preparing for wave ${nextWaveIndex + 1}.`);
          setCurrentWaveNumber(nextWaveIndex);
          setSpawnedEnemiesCount(0); 
          setTotalEnemiesThisWave(0); 
        }
      }
    }
    setEnemies(enemiesAfterCleanup); // Set state with the final list of enemies for this tick
  };

  const handlePlaceTower = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!placingTowerType || !gameAreaRef.current || !gameActiveRef.current) return;
    const towerTypeDetails = TOWER_TYPES[placingTowerType as keyof typeof TOWER_TYPES];
    if (!towerTypeDetails || playerState.currency < towerTypeDetails.cost) {
      alert('Not enough fish treats or invalid cat type!');
      setPlacingTowerType(null);
      return;
    }

    const rect = gameAreaRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    const towerX = x - TOWER_SIZE / 2;
    const towerY = y - TOWER_SIZE / 2;

    const towerRect = { x: towerX, y: towerY, width: TOWER_SIZE, height: TOWER_SIZE };
    for (let i = 0; i < ENEMY_PATH.length - 1; i++) {
        const p1 = ENEMY_PATH[i];
        const p2 = ENEMY_PATH[i+1];
        const segmentMinX = Math.min(p1.x, p2.x) - PATH_NO_BUILD_ZONE_WIDTH / 2;
        const segmentMaxX = Math.max(p1.x, p2.x) + PATH_NO_BUILD_ZONE_WIDTH / 2;
        const segmentMinY = Math.min(p1.y, p2.y) - PATH_NO_BUILD_ZONE_WIDTH / 2;
        const segmentMaxY = Math.max(p1.y, p2.y) + PATH_NO_BUILD_ZONE_WIDTH / 2;

        if (towerRect.x < segmentMaxX && towerRect.x + towerRect.width > segmentMinX &&
            towerRect.y < segmentMaxY && towerRect.y + towerRect.height > segmentMinY) {
            alert("Cannot place cat too close to the mouse path!");
            setPlacingTowerType(null);
            return;
        }
    }
    for (const existingTower of towers) {
        const distSq = Math.pow(existingTower.x - towerX, 2) + Math.pow(existingTower.y - towerY, 2);
        if (distSq < Math.pow(TOWER_SIZE * 0.9, 2)) { // Reduced slightly to allow closer packing if desired
            alert("Cannot place cat on top of another cat!");
            setPlacingTowerType(null);
            return;
        }
    }

    setTowers(prev => [...prev, {
      id: `tower-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: placingTowerType,
      x: towerX,
      y: towerY,
      level: 1,
      cost: towerTypeDetails.cost,
      damage: towerTypeDetails.damage,
      range: towerTypeDetails.range,
      attackSpeed: towerTypeDetails.attackSpeed,
    }]);
    setPlayerState(prev => ({ ...prev, currency: prev.currency - towerTypeDetails.cost }));
    setPlacingTowerType(null);
  };

  const selectTowerToPlace = (type: string) => {
    if (!gameActiveRef.current && currentWaveNumber === 0 && !gameOver && !victory) {
        alert("Start the game first before placing cats.");
        return;
    }
    if(!gameActiveRef.current && currentWaveNumber > 0 && !gameOver && !victory) {
        alert("Start the next wave before placing more cats, or game is paused.");
        return;
    }
    if (!gameActiveRef.current) return;

    const towerDetails = TOWER_TYPES[type as keyof typeof TOWER_TYPES];
    if (towerDetails && playerState.currency >= towerDetails.cost) {
        setPlacingTowerType(type);
    } else if (towerDetails && playerState.currency < towerDetails.cost) {
        alert("Not enough fish treats for this cat!");
    }
  };
  
  const resetGame = (isFullReset: boolean = true) => {
    console.log(`[resetGame] Called. isFullReset: ${isFullReset}`);
    waveSpawnTimeoutRefs.current.forEach(clearTimeout);
    waveSpawnTimeoutRefs.current = [];

    if (gameTickIntervalRef.current) {
      clearInterval(gameTickIntervalRef.current);
      gameTickIntervalRef.current = null;
    }

    setEnemies([]);
    setProjectiles([]);
    setTowers([]); // Reset towers on full reset
    setPlacingTowerType(null);
    setGameOver(false);
    setVictory(false);
    setSpawnedEnemiesCount(0);
    setTotalEnemiesThisWave(0);

    if (isFullReset) {
      setPlayerState({ currency: INITIAL_CURRENCY, lives: INITIAL_LIVES });
      setCurrentWaveNumber(0); // Reset to the very first wave (0-indexed)
      setGameActive(false); 
      gameActiveRef.current = false;
      console.log("[resetGame] Game fully reset. Ready to start wave 1 via button click.");
    } else {
      // This 'soft reset' case might be used between waves if needed,
      // but current logic handles wave progression without it.
      // For now, it mainly clears active game elements.
      setGameActive(false);
      gameActiveRef.current = false; 
      console.log("[resetGame] Game elements cleared, wave number preserved for next wave start.");
    }
  };
  
  const handleClose = () => {
    resetGame(true);
    onClose();
  };

  const getPathString = (path: {x:number, y:number}[]) => path.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  console.log('[Render] Enemies count:', enemies.length, enemies, 'Game Active:', gameActiveRef.current, 'Current Wave:', currentWaveNumber);

  if (gameOver) {
      return (
          <div className="tower-tycoon-game-modal">
              <div className="tower-tycoon-game-content game-over-content" style={{ width: `${GAME_WIDTH + 190 + 25}px` }}>
                  <h2>Oh No! 🐱</h2>
                  <p>The mice overwhelmed your defenses!</p>
                  <p>Wave Reached: {currentWaveNumber > 0 ? currentWaveNumber -1 : 0}</p> 
                  <button onClick={() => resetGame(false)} className="control-button">Try Again</button>
                  <button onClick={handleClose} className="control-button close-button-game">Close Game</button>
              </div>
          </div>
      );
  }
  if (victory) {
    return (
        <div className="tower-tycoon-game-modal">
            <div className="tower-tycoon-game-content game-victory-content" style={{ width: `${GAME_WIDTH + 190 + 25}px` }}>
                <h2>Purrfect Victory! 🎉</h2>
                <p>You and Sofie defeated all the mice!</p>
                <p>Final Cat Lives: {playerState.lives}</p>
                <p>Final Fish Treats: {playerState.currency}</p>
                <button onClick={() => resetGame(false)} className="control-button">Play Again</button>
                <button onClick={handleClose} className="control-button close-button-game">Close Game</button>
            </div>
        </div>
      );
  }

  return (
    <div className="tower-tycoon-game-modal">
      <div className="tower-tycoon-game-content" style={{ width: `${GAME_WIDTH + 190 + 25}px` }}>
        <div className="game-header">
          <h2>Sofie's Cat Defense</h2>
          <button onClick={handleClose} className="close-button-game">X</button>
        </div>
        
        <div className="game-ui-and-area">
            <div 
                ref={gameAreaRef} 
                className="game-area" 
                style={{ width: GAME_WIDTH, height: GAME_HEIGHT, cursor: placingTowerType ? 'copy' : 'default' }}
                onClick={handlePlaceTower}
            >
                <svg className="path-svg-nobuild" width={GAME_WIDTH} height={GAME_HEIGHT}>
                    <path 
                        d={getPathString(ENEMY_PATH)}
                        stroke="rgba(255, 223, 0, 0.2)" 
                        strokeWidth={PATH_NO_BUILD_ZONE_WIDTH} 
                        strokeLinecap="butt" /* Changed */
                        strokeLinejoin="miter" /* Changed */
                        fill="none" 
                    />
                </svg>
                <svg className="path-svg" width={GAME_WIDTH} height={GAME_HEIGHT}>
                    <path 
                        d={getPathString(ENEMY_PATH)}
                        stroke="#8B4513" 
                        strokeWidth={PATH_STROKE_WIDTH} 
                        strokeLinecap="butt" /* Changed */
                        strokeLinejoin="miter" /* Changed */
                        fill="none" 
                    />
                </svg>

                {towers.map(tower => {
                    const towerType = TOWER_TYPES[tower.type as keyof typeof TOWER_TYPES];
                    return (
                        <div 
                            key={tower.id} 
                            className="tower"
                            style={{
                                left: tower.x, 
                                top: tower.y, 
                                width: TOWER_SIZE, 
                                height: TOWER_SIZE,
                                backgroundColor: towerType?.color || 'gray',
                            }}
                        />
                    );
                })}

                {enemies.map(enemy => {
                    const enemyType = ENEMY_TYPES[enemy.type as keyof typeof ENEMY_TYPES];
                    return (
                        <div 
                            key={enemy.id} 
                            className={`enemy enemy-${enemy.type}`} 
                            style={{
                                left: enemy.position.x, 
                                top: enemy.position.y, 
                                width: ENEMY_SIZE, 
                                height: ENEMY_SIZE,
                                backgroundColor: enemyType?.color || 'pink' 
                            }}
                        >
                            <div className="health-bar-background">
                                <div 
                                    className="health-bar-foreground"
                                    style={{ width: `${(enemy.health / enemy.maxHealth) * 100}%`}}
                                ></div>
                            </div>
                        </div>
                    );
                })}

                {projectiles.map(p => (
                    <div key={p.id} className="projectile" style={{left: p.x - 6, top: p.y - 6, backgroundColor: p.color}} />
                ))}
            </div>

            <div className="game-controls">
                <h3>🐱 Game Info 🐱</h3>
                <p>Fish Treats: {playerState.currency}</p>
                <p>Cat Lives: {playerState.lives}</p>
                <p>Wave: {gameActive || victory || gameOver ? currentWaveNumber + 1 : currentWaveNumber > 0 ? currentWaveNumber +1 : 0} / {GAME_WAVES.length}</p>
                
                <button onClick={handleStartNextWave} disabled={gameActive && !gameOver && !victory}>
                  {gameOver || victory ? "Play Again" : gameActive ? "Mice Incoming..." : currentWaveNumber >= GAME_WAVES.length ? "PURRFECT!" : `Start Mouse Wave ${currentWaveNumber + 1}`}
                </button>
                
                <h4>🐾 Available Cats 🐾</h4>
                {Object.entries(TOWER_TYPES).map(([typeKey, details]) => (
                    <button 
                        key={typeKey} 
                        onClick={() => selectTowerToPlace(typeKey)} 
                        disabled={placingTowerType === typeKey || playerState.currency < details.cost || (!gameActiveRef.current && currentWaveNumber > 0 && !victory && !gameOver)}
                        className={`control-button tower-button ${placingTowerType === typeKey ? 'selected' : ''}`}
                        style={{backgroundColor: details.color}}
                    >
                        <span className="tower-button-name">{details.displayName}</span>
                        <span className="tower-button-cost">(Cost: {details.cost})</span>
                    </button>
                ))}
                <p className="placing-tower-info">
                    {placingTowerType ? `Placing: ${TOWER_TYPES[placingTowerType as keyof typeof TOWER_TYPES]?.displayName}.` : (currentWaveNumber === 0 ? 'Start game to place cats.' : (!gameActiveRef.current && !victory && !gameOver ? 'Start next wave to place cats.': 'Select a cat to place.')) }
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default TowerTycoonGame; 