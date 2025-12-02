import React, { createContext, useContext, useState, ReactNode, useEffect, useRef, useCallback } from 'react';
import * as Tone from 'tone';
import { booths as gameBooths, junimoDefinitions } from '../data/gameData';
import backgroundMusicFile from '../assets/audio/13. Summer (Natures Crescendo).mp3';
import endingSceneMusicFile from '../assets/audio/19. Dance Of The Moonlight Jellies.mp3';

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
  numberOfMinigamesToWin: number;
  numberOfJunimosToCollect: number;
  allObjectivesMet: boolean;
  townSquareUnlocked: boolean;
  finalSceneActive: boolean;
  setFinalSceneActive: React.Dispatch<React.SetStateAction<boolean>>;
  completeAllObjectives: () => void;
  gameCompleted: boolean;
  setGameCompleted: React.Dispatch<React.SetStateAction<boolean>>;
  resetGameForPlayAgain: () => void;
  playBackgroundMusic: () => void;
  pauseBackgroundMusic: () => void;
  isBackgroundMusicPlaying: boolean;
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
  numberOfMinigamesToWin: 5,
  numberOfJunimosToCollect: 5,
  allObjectivesMet: false,
  townSquareUnlocked: false,
  finalSceneActive: false,
  setFinalSceneActive: () => {},
  completeAllObjectives: () => {},
  gameCompleted: false,
  setGameCompleted: () => {},
  resetGameForPlayAgain: () => {},
  playBackgroundMusic: () => {},
  pauseBackgroundMusic: () => {},
  isBackgroundMusicPlaying: false,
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

  // New state variables
  const [numberOfMinigamesToWin] = useState<number>(5);
  const [numberOfJunimosToCollect] = useState<number>(5);
  const [allObjectivesMet, setAllObjectivesMet] = useState<boolean>(false);
  const [townSquareUnlocked, setTownSquareUnlocked] = useState<boolean>(false);
  const [finalSceneActive, setFinalSceneActive] = useState<boolean>(false);
  const [gameCompleted, setGameCompleted] = useState<boolean>(false);

  const backgroundAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isBackgroundMusicPlaying, setIsBackgroundMusicPlaying] = useState<boolean>(false);
  const endingSceneAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isEndingMusicPlaying, setIsEndingMusicPlaying] = useState<boolean>(false);

  useEffect(() => {
    backgroundAudioRef.current = new Audio(backgroundMusicFile);
    backgroundAudioRef.current.loop = true;
    backgroundAudioRef.current.oncanplaythrough = () => {};
    backgroundAudioRef.current.onerror = (e) => console.error("Error with background audio element:", e);
    return () => {
      backgroundAudioRef.current?.pause();
      backgroundAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    endingSceneAudioRef.current = new Audio(endingSceneMusicFile);
    endingSceneAudioRef.current.loop = true;
    endingSceneAudioRef.current.oncanplaythrough = () => {};
    endingSceneAudioRef.current.onerror = (e) => console.error("Error with ending scene audio element:", e);
    return () => {
      endingSceneAudioRef.current?.pause();
      endingSceneAudioRef.current = null;
    };
  }, []);

  const playBackgroundMusic = useCallback(() => {
    if (isEndingMusicPlaying) {
      return;
    }
    if (backgroundAudioRef.current) {
      Tone.start().then(() => {
        const playPromise = backgroundAudioRef.current?.play();
        if (playPromise !== undefined) {
          playPromise.then(_ => {
            setIsBackgroundMusicPlaying(true);
          }).catch(error => {
            console.error("Error trying to play background music:", error);
            setIsBackgroundMusicPlaying(false);
          });
        } else {
          setIsBackgroundMusicPlaying(false);
        }
      }).catch(error => {
        console.error("Error starting Tone.js audio context:", error);
        const playPromise = backgroundAudioRef.current?.play();
        if (playPromise !== undefined) {
          playPromise.then(_ => {
            setIsBackgroundMusicPlaying(true);
          }).catch(err => {
            console.error("Error trying to play background music (after Tone.start failed):", err);
            setIsBackgroundMusicPlaying(false);
          });
        } else {
           setIsBackgroundMusicPlaying(false);
        }
      });
    } else {
      setIsBackgroundMusicPlaying(false);
    }
  }, [isEndingMusicPlaying, setIsBackgroundMusicPlaying]);

  const pauseBackgroundMusic = useCallback(() => {
    if (backgroundAudioRef.current) {
      backgroundAudioRef.current.pause();
      setIsBackgroundMusicPlaying(false);
    }
  }, [setIsBackgroundMusicPlaying]);

  const playEndingSceneMusic = useCallback(() => {
    if (endingSceneAudioRef.current) {
      pauseBackgroundMusic();
      console.log("Attempting to play ending scene music...");
      Tone.start().then(() => {
        const playPromise = endingSceneAudioRef.current?.play();
        if (playPromise !== undefined) {
          playPromise.then(_ => {
            console.log("Ending scene music playback started successfully.");
            setIsEndingMusicPlaying(true);
          }).catch(error => {
            console.error("Error trying to play ending scene music:", error);
            setIsEndingMusicPlaying(false);
          });
        } else {
          setIsEndingMusicPlaying(false);
        }
      }).catch(error => {
        console.error("Error starting Tone.js for ending scene music:", error);
        setIsEndingMusicPlaying(false);
      });
    } else {
      setIsEndingMusicPlaying(false);
    }
  }, [pauseBackgroundMusic, setIsEndingMusicPlaying]);

  const stopEndingSceneMusic = useCallback(() => {
    if (endingSceneAudioRef.current) {
      endingSceneAudioRef.current.pause();
      endingSceneAudioRef.current.currentTime = 0;
      setIsEndingMusicPlaying(false);
    }
  }, [setIsEndingMusicPlaying]);

  useEffect(() => {
    if (finalSceneActive) {
      playEndingSceneMusic();
    } else {
      if (isEndingMusicPlaying) {
          stopEndingSceneMusic();
          playBackgroundMusic();
      }
    }
  }, [finalSceneActive, playEndingSceneMusic, stopEndingSceneMusic, playBackgroundMusic, isEndingMusicPlaying]);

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

  // Function to complete all objectives (for development)
  const completeAllObjectives = () => {
    console.log("DEV: Completing all objectives...");
    // Mark all games as played
    const newBoothStates = { ...boothStates };
    for (const boothId in gameBooths) {
      newBoothStates[boothId] = {
        ...(newBoothStates[boothId] || { gamePlayed: false, characterDialogueStage: 0 }),
        gamePlayed: true,
        characterDialogueStage: 1, // Also advance dialogue stage
      };
    }
    setBoothStates(newBoothStates);

    // Find all Junimos
    const allJunimoIds = junimoDefinitions.map(j => j.id);
    setJunimosFound(allJunimoIds);

    // Directly set allObjectivesMet and townSquareUnlocked to true
    // This bypasses the useEffect for immediate testing, though the useEffect would also catch it.
    setAllObjectivesMet(true);
    setTownSquareUnlocked(true);
    console.log("DEV: All objectives marked as complete. Booth states and Junimos updated.");
  };

  const resetGameForPlayAgain = () => {
    console.log("Resetting game for play again...");
    // Reset player position to a default starting point
    setPlayerPosition({ x: 400, y: 300 }); // Or your defined SAFE_SPAWN_POSITION
    // Reset booth states (all games unplayed, dialogue stage 0)
    const initialBoothStates: Record<string, BoothState> = {};
    for (const boothId in gameBooths) {
        initialBoothStates[boothId] = { gamePlayed: false, characterDialogueStage: 0 };
    }
    setBoothStates(initialBoothStates);
    // Reset Junimos found
    setJunimosFound([]);
    // Reset objective trackers
    setAllObjectivesMet(false);
    setTownSquareUnlocked(false);
    // Reset scene/game completion flags
    setFinalSceneActive(false);
    setGameCompleted(false);
    // Explicitly stop ending scene music if it was playing, as finalSceneActive might already be false
    if (isEndingMusicPlaying) {
        stopEndingSceneMusic();
    }
    // Attempt to restart main background music after reset
    playBackgroundMusic(); 
    console.log("Game has been reset.");
  };

  // Effect to check if all objectives are met
  useEffect(() => {
    const gamesWon = Object.values(boothStates).filter(booth => booth.gamePlayed).length;
    const junimosCollected = junimosFound.length;

    if (gamesWon >= numberOfMinigamesToWin && junimosCollected >= numberOfJunimosToCollect) {
      setAllObjectivesMet(true);
    } else {
      setAllObjectivesMet(false); // Ensure it can be reset if needed (e.g. game reset feature)
    }
  }, [boothStates, junimosFound, numberOfMinigamesToWin, numberOfJunimosToCollect]);

  // Effect to unlock town square when all objectives are met
  useEffect(() => {
    if (allObjectivesMet) {
      setTownSquareUnlocked(true);
      // Optionally, you could trigger a notification or an event here
      console.log("All objectives met! Town Square is now unlocked.");
    } else {
        // If objectives are somehow unmet later, lock the square (optional, depends on game logic)
        setTownSquareUnlocked(false);
    }
  }, [allObjectivesMet]);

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
        numberOfMinigamesToWin,
        numberOfJunimosToCollect,
        allObjectivesMet,
        townSquareUnlocked,
        finalSceneActive,
        setFinalSceneActive,
        completeAllObjectives,
        gameCompleted,
        setGameCompleted,
        resetGameForPlayAgain,
        playBackgroundMusic,
        pauseBackgroundMusic,
        isBackgroundMusicPlaying,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

// Custom hook for easier context use
export const useGame = () => useContext(GameContext); 