import React, { createContext, useContext, useState, ReactNode } from 'react';

// Define types for our game state
export type Position = {
  x: number;
  y: number;
};

export type WorldSize = {
  width: number;
  height: number;
};

export type Item = {
  itemId: string;
  name: string;
  icon: string;
  description: string;
};

export type MiniGame = {
  type: string;
  boothId: string;
} | null;

export type BoothState = {
  gamePlayed: boolean;
  characterDialogueStage: number;
};

// Direction type used by movement/avatar
export type Direction = 'down' | 'up' | 'left' | 'right';

type GameContextType = {
  playerPosition: Position;
  setPlayerPosition: React.Dispatch<React.SetStateAction<Position>>;
  worldSize: WorldSize;
  viewportSize: {width: number, height: number};
  cameraPosition: Position;
  setCameraPosition: React.Dispatch<React.SetStateAction<Position>>;
  playerSprite: string;
  setPlayerSprite: React.Dispatch<React.SetStateAction<string>>;
  playerInventory: Item[];
  addItemToInventory: (item: Item) => void;
  activeMiniGame: MiniGame;
  setActiveMiniGame: React.Dispatch<React.SetStateAction<MiniGame>>;
  boothStates: Record<string, BoothState>;
  updateBoothState: (boothId: string, state: Partial<BoothState>) => void;
  junimosFound: string[];
  addFoundJunimo: (junimoId: string) => void;
  direction: Direction;
  setDirection: React.Dispatch<React.SetStateAction<Direction>>;
  isMoving: boolean;
  setIsMoving: React.Dispatch<React.SetStateAction<boolean>>;
};

// Default viewport size (visible game area)
const DEFAULT_VIEWPORT_WIDTH = 800;
const DEFAULT_VIEWPORT_HEIGHT = 600;

// Default world size (total explorable area)
const DEFAULT_WORLD_WIDTH = 2000;
const DEFAULT_WORLD_HEIGHT = 2000;

// Create context with default values
const GameContext = createContext<GameContextType>({
  playerPosition: { x: 400, y: 300 },
  setPlayerPosition: () => {},
  worldSize: { width: DEFAULT_WORLD_WIDTH, height: DEFAULT_WORLD_HEIGHT },
  viewportSize: { width: DEFAULT_VIEWPORT_WIDTH, height: DEFAULT_VIEWPORT_HEIGHT },
  cameraPosition: { x: 0, y: 0 },
  setCameraPosition: () => {},
  playerSprite: 'default_avatar.png',
  setPlayerSprite: () => {},
  playerInventory: [],
  addItemToInventory: () => {},
  activeMiniGame: null,
  setActiveMiniGame: () => {},
  boothStates: {},
  updateBoothState: () => {},
  junimosFound: [],
  addFoundJunimo: () => {},
  direction: 'down',
  setDirection: () => {},
  isMoving: false,
  setIsMoving: () => {},
});

// Provider component
export const GameProvider = ({ children }: { children: ReactNode }) => {
  const [playerPosition, setPlayerPosition] = useState<Position>({ x: 400, y: 300 });
  const [worldSize] = useState<WorldSize>({ width: DEFAULT_WORLD_WIDTH, height: DEFAULT_WORLD_HEIGHT });
  const [viewportSize] = useState({ width: DEFAULT_VIEWPORT_WIDTH, height: DEFAULT_VIEWPORT_HEIGHT });
  const [cameraPosition, setCameraPosition] = useState<Position>({ x: 0, y: 0 });
  const [playerSprite, setPlayerSprite] = useState<string>('default_avatar.png');
  const [playerInventory, setPlayerInventory] = useState<Item[]>([]);
  const [activeMiniGame, setActiveMiniGame] = useState<MiniGame>(null);
  const [boothStates, setBoothStates] = useState<Record<string, BoothState>>({});
  const [junimosFound, setJunimosFound] = useState<string[]>([]);
  const [direction, setDirection] = useState<Direction>('down');
  const [isMoving, setIsMoving] = useState<boolean>(false);

  const addItemToInventory = (item: Item) => {
    setPlayerInventory((prevItems) => [...prevItems, item]);
  };

  const updateBoothState = (boothId: string, state: Partial<BoothState>) => {
    setBoothStates((prevStates) => ({
      ...prevStates,
      [boothId]: {
        ...(prevStates[boothId] || { gamePlayed: false, characterDialogueStage: 0 }), // Ensure default exists
        ...state,
      },
    }));
  };

  const addFoundJunimo = (junimoId: string) => {
    // Avoid adding duplicates
    setJunimosFound((prevFound) => prevFound.includes(junimoId) ? prevFound : [...prevFound, junimoId]);
  };

  return (
    <GameContext.Provider
      value={{
        playerPosition,
        setPlayerPosition,
        worldSize,
        viewportSize,
        cameraPosition,
        setCameraPosition,
        playerSprite,
        setPlayerSprite,
        playerInventory,
        addItemToInventory,
        activeMiniGame,
        setActiveMiniGame,
        boothStates,
        updateBoothState,
        junimosFound,
        addFoundJunimo,
        direction,
        setDirection,
        isMoving,
        setIsMoving,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

// Custom hook for easier context use
export const useGame = () => useContext(GameContext); 