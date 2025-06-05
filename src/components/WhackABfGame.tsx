import React, { useState, useEffect, useRef, useCallback } from 'react';
import './WhackABfGame.css';
import { useGame } from '../contexts/GameContext'; // Corrected import path
import flowerDanceAudio from '../assets/audio/09. Flower Dance.mp3'; // Import the new audio file

// Import images from the new src/assets location
import bailey1img from '../assets/whack-a-bf/bailey1.png';
import bailey2img from '../assets/whack-a-bf/bailey2.png';
import bailey3img from '../assets/whack-a-bf/bailey3.png';

// Define image sources directly using the imported variables
const baileyImageSources = [
  bailey1img,
  bailey2img,
  bailey3img,
];

interface MoleState {
  id: number;
  isActive: boolean;
  isWhacked: boolean;
  imageSrc: string; // Changed from imageIndex to imageSrc
}

interface WhackABfGameProps {
  boothId: string;
  onClose: () => void;
}

// --- Game Configuration ---
const GRID_SIZE = 3; // 3x3 grid
const NUM_HOLES = GRID_SIZE * GRID_SIZE;
const GAME_DURATION_SECONDS = 30;
const MOLE_ACTIVE_DURATION_MS = 850; // How long a mole stays up
const MIN_MOLE_INTERVAL_MS = 400; // Minimum time between new moles appearing
const MAX_MOLE_INTERVAL_MS = 1200; // Maximum time between new moles appearing

const initializeMoles = (): MoleState[] => {
  return Array.from({ length: NUM_HOLES }, (_, index) => ({
    id: index,
    isActive: false,
    isWhacked: false,
    imageSrc: baileyImageSources[0], // Default image, can be any or empty
  }));
};

const WhackABfGame: React.FC<WhackABfGameProps> = ({ boothId, onClose }) => {
  const [moles, setMoles] = useState<MoleState[]>(initializeMoles());
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION_SECONDS);
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameOver'>('idle');
  const [highScore, setHighScore] = useState<number | null>(() => {
    const savedScore = localStorage.getItem(`whackABfHighScore_${boothId}`);
    return savedScore ? parseInt(savedScore, 10) : null;
  });
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);

  const { updateBoothState, playBackgroundMusic, pauseBackgroundMusic, isBackgroundMusicPlaying } = useGame();
  const wasMainBgMusicPlaying = useRef(false);
  const gameAudioRef = useRef<HTMLAudioElement | null>(null);

  const gameTimerRef = useRef<NodeJS.Timeout | null>(null);
  const moleActivationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const activeMoleTimeoutsRef = useRef<Map<number, NodeJS.Timeout>>(new Map());

  // Initialize game audio element
  useEffect(() => {
    gameAudioRef.current = new Audio(flowerDanceAudio);
    gameAudioRef.current.loop = true;
    return () => {
      gameAudioRef.current?.pause();
      gameAudioRef.current = null;
    };
  }, []);

  const activateRandomMole = useCallback(() => {
    const availableMoles = moles.filter(mole => !mole.isActive);
    if (availableMoles.length === 0) return;

    const randomIndexInAvailable = Math.floor(Math.random() * availableMoles.length);
    const moleToActivate = availableMoles[randomIndexInAvailable];
    const randomImageSrc = baileyImageSources[Math.floor(Math.random() * baileyImageSources.length)];
    
    console.log(`[WhackABfGame] Activating mole id ${moleToActivate.id} with imageSrc: ${randomImageSrc}`);

    setMoles(prevMoles => {
      return prevMoles.map(mole =>
        mole.id === moleToActivate.id ? { ...mole, isActive: true, isWhacked: false, imageSrc: randomImageSrc } : mole
      );
    });

    // Automatically hide the mole after a duration if not whacked
    const timeoutId = setTimeout(() => {
      setMoles(prevMoles =>
        prevMoles.map(mole =>
          mole.id === moleToActivate.id ? { ...mole, isActive: false } : mole
        )
      );
      activeMoleTimeoutsRef.current.delete(moleToActivate.id);
    }, MOLE_ACTIVE_DURATION_MS);
    activeMoleTimeoutsRef.current.set(moleToActivate.id, timeoutId);

  }, [moles]);

  const scheduleNextMole = useCallback(() => {
    if (gameState !== 'playing') return;
    const interval = Math.random() * (MAX_MOLE_INTERVAL_MS - MIN_MOLE_INTERVAL_MS) + MIN_MOLE_INTERVAL_MS;
    console.log(`[WhackABfGame] scheduleNextMole: Next mole in ${interval.toFixed(0)}ms`);
    moleActivationTimerRef.current = setTimeout(() => {
      activateRandomMole();
      scheduleNextMole(); // Schedule the next one
    }, interval);
  }, [gameState, activateRandomMole]);

  const startGame = () => {
    console.log('[WhackABfGame] startGame called');
    setScore(0);
    setTimeLeft(GAME_DURATION_SECONDS);
    setMoles(initializeMoles());
    setGameState('playing');
    setIsNewHighScore(false);

    wasMainBgMusicPlaying.current = isBackgroundMusicPlaying;
    if (wasMainBgMusicPlaying.current) {
      console.log("[WhackABfGame] Main background music was playing. Pausing it.");
      pauseBackgroundMusic();
    }
    gameAudioRef.current?.play().catch(e => console.error("Error playing WhackABf game audio:", e));
    console.log("[WhackABfGame] Started Flower Dance audio.");
  };

  const stopGameMusic = useCallback(() => {
    if (gameAudioRef.current) {
      gameAudioRef.current.pause();
      gameAudioRef.current.currentTime = 0;
      console.log("[WhackABfGame] Stopped Flower Dance audio.");
    }
    if (wasMainBgMusicPlaying.current) {
      console.log("[WhackABfGame] Main background music was playing. Resuming it.");
      playBackgroundMusic();
    }
  }, [playBackgroundMusic]); // pauseBackgroundMusic is not needed here as we only resume main BG

  const stopGame = useCallback((isTimeUp: boolean = true) => {
    setGameState('gameOver');
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    if (moleActivationTimerRef.current) clearInterval(moleActivationTimerRef.current);
    activeMoleTimeoutsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
    activeMoleTimeoutsRef.current.clear();

    stopGameMusic(); // Stop game-specific music and resume main BG if needed

    if (isTimeUp) {
        const currentFinalScore = score;
        if (highScore === null || currentFinalScore > highScore) {
            setIsNewHighScore(true);
            setHighScore(currentFinalScore);
            localStorage.setItem(`whackABfHighScore_${boothId}`, currentFinalScore.toString());
        }
        // Mark the game as played when the timer runs out and game is over
        updateBoothState(boothId, { gamePlayed: true });
        console.log(`[WhackABfGame] Game over for booth ${boothId}. Marked as played.`);
    }
  }, [score, highScore, boothId, updateBoothState, stopGameMusic]);

  useEffect(() => {
    if (gameState === 'playing') {
      gameTimerRef.current = setInterval(() => {
        setTimeLeft(prevTime => {
          if (prevTime <= 1) {
            if (gameTimerRef.current) clearInterval(gameTimerRef.current);
            console.log('[WhackABfGame] Time up, stopping game from timer effect');
            stopGame(true);
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);
    } else {
      if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    }
    return () => {
      if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    };
  }, [gameState, stopGame]);

  useEffect(() => {
    if (gameState === 'playing') {
      console.log('[WhackABfGame] gameState is playing, calling scheduleNextMole from useEffect');
      scheduleNextMole();
    }
    return () => {
      if (moleActivationTimerRef.current) {
        clearTimeout(moleActivationTimerRef.current);
      }
    };
  }, [gameState, scheduleNextMole]);

  // Cleanup on unmount - ensure game music is stopped and main BG music is potentially resumed
  useEffect(() => {
    return () => {
        console.log("[WhackABfGame] Unmounting. Performing cleanup.");
        stopGameMusic();
    };
  }, [stopGameMusic]);

  const handleMoleWhack = (moleId: number) => {
    if (gameState !== 'playing') return;

    const targetMole = moles.find(m => m.id === moleId);
    if (targetMole && targetMole.isActive && !targetMole.isWhacked) {
      setScore(prevScore => prevScore + 10);
      setMoles(prevMoles =>
        prevMoles.map(mole =>
          mole.id === moleId ? { ...mole, isActive: false, isWhacked: true } : mole // Immediately hide and mark whacked
        )
      );
      // Clear the automatic hiding timeout for this mole as it was whacked
      const timeoutId = activeMoleTimeoutsRef.current.get(moleId);
      if (timeoutId) {
        clearTimeout(timeoutId);
        activeMoleTimeoutsRef.current.delete(moleId);
      }
      // Optional: briefly show whacked state then fully reset
      setTimeout(() => {
        setMoles(prevMoles => prevMoles.map(m => m.id === moleId ? {...m, isWhacked: false} : m));
      }, 300); 
    }
  };

  const handleClose = () => {
    if (gameState === 'playing' || gameState === 'gameOver') { // Ensure game is actually running or over to stop
        stopGame(false); 
    }
    onClose();
  };

  const resetGame = () => {
    stopGame(false); // Stop current game processes, including its music.
    startGame();     // Start a new game, which will start its own music.
  };

  console.log('[WhackABfGame] Rendering with moles state:', moles);
  console.log('[WhackABfGame] Current gameState:', gameState);

  return (
    <div className="whack-a-bf-overlay">
      <div className={`whack-a-bf-container ${gameState === 'gameOver' ? 'game-over' : ''}`}>
        {gameState !== 'gameOver' && (
            <button className="whack-a-bf-close-button" onClick={handleClose}>×</button>
        )}
        <h2>Whack a BF!</h2>

        {gameState === 'idle' && (
          <div className="whack-a-bf-start-screen">
            <p>Get ready to whack some BFs!</p>
            {highScore !== null && <p>High Score: {highScore}</p>}
            <button onClick={startGame} className="whack-a-bf-button">Start Game</button>
          </div>
        )}

        {(gameState === 'playing' || gameState === 'gameOver') && (
          <>
            <div className="whack-a-bf-stats">
              <span>Score: {score}</span>
              <span>Time Left: {timeLeft}s</span>
            </div>
            <div className="whack-a-bf-grid">
              {moles.map(mole => {
                // ADD CONSOLE LOG HERE
                console.log(`[WhackABfGame] Rendering mole: ID=${mole.id}, isActive=${mole.isActive}, isWhacked=${mole.isWhacked}, imageSrc=${mole.imageSrc}`);
                return (
                  <div
                    key={mole.id}
                    className={`whack-a-bf-hole ${mole.isActive ? 'active' : ''} ${mole.isWhacked ? 'whacked' : ''}`}
                    onClick={() => handleMoleWhack(mole.id)}
                  >
                    {mole.isActive && !mole.isWhacked && (
                      <img 
                        src={mole.imageSrc}
                        alt="Bailey"
                        className="mole-image"
                      />
                    )}
                    {mole.isWhacked && <div className="whacked-shape">💥</div>}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {gameState === 'gameOver' && (
          <div className="whack-a-bf-popup-overlay">
            <div className="whack-a-bf-popup-content">
              <h3>Game Over!</h3>
              <p>Your final score: {score}</p>
              {isNewHighScore ? (
                <p className="new-high-score">✨ New High Score! ✨</p>
              ) : (
                highScore !== null && <p>High Score: {highScore}</p>
              )}
              <div className="whack-a-bf-popup-buttons">
                <button onClick={resetGame} className="whack-a-bf-button">Play Again</button>
                <button onClick={onClose} className="whack-a-bf-button">Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WhackABfGame; 