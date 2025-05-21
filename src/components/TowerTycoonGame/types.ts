// Types for Tower Tycoon Game

export interface Enemy {
  id: string;
  type: string; // e.g., 'goblin', 'bat' - for different behaviors and images
  health: number;
  speed: number;
  position: { x: number; y: number }; // Current position on the path
  pathIndex: number; // Current target point index in the path array
  reward: number; // Currency dropped on defeat
}

export interface Tower {
  id: string;
  type: string; // e.g., 'basic', 'cannon' - for different behaviors and images
  x: number;
  y: number;
  level: number;
  cost: number;
  damage: number;
  range: number; // Radius of attack
  attackSpeed: number; // Attacks per second
  lastAttackTime?: number; // Timestamp of the last attack
  targetId?: string | null; // ID of the current enemy target
}

export interface GameWave {
  waveNumber: number;
  enemies: Array<{ type: string; count: number; spawnDelay?: number }>; // Defines enemies in this wave
  // Potentially add reward for completing wave, or special conditions
}

export interface PlayerState {
  currency: number;
  lives: number;
}

// Add more types as needed, e.g., for projectiles, game board cells, etc. 