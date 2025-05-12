import React, { useState, useEffect, useRef, useCallback } from 'react';
import './MemoryGame.css'; // We'll create this CSS file next

// Define the structure for a card
interface Card {
  id: number;
  color: string; // Placeholder for image later
  isFlipped: boolean;
  isMatched: boolean;
}

// Props for the MemoryGame component
interface MemoryGameProps {
  boothId: string; // To potentially fetch/store high scores
  onClose: () => void; // Function to close the modal
}

// --- Game Configuration ---
const GRID_SIZE = 4; // 4x4 grid
const NUM_CARDS = GRID_SIZE * GRID_SIZE;
const CARD_COLORS = ['#FF5733', '#33FF57', '#3357FF', '#F3FF33', '#FF33F3', '#33FFF3', '#DAF7A6', '#FFC300']; // 8 colors for 16 cards
const FLIP_DELAY_MS = 750; // How long mismatched cards stay revealed

// Helper function to shuffle an array
const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Initialize the game board
const initializeCards = (): Card[] => {
  const colors = CARD_COLORS.slice(0, NUM_CARDS / 2);
  const pairedColors = [...colors, ...colors];
  const shuffledColors = shuffleArray(pairedColors);
  return shuffledColors.map((color, index) => ({
    id: index,
    color: color,
    isFlipped: false,
    isMatched: false,
  }));
};

const MemoryGame: React.FC<MemoryGameProps> = ({ boothId, onClose }) => {
  const [cards, setCards] = useState<Card[]>(initializeCards());
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [timer, setTimer] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isGameWon, setIsGameWon] = useState<boolean>(false); // State for win pop-up
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false); // State for high score message
  const [highScore, setHighScore] = useState<number | null>(() => {
    const savedScore = localStorage.getItem(`memoryGameHighScore_${boothId}`);
    return savedScore ? parseInt(savedScore, 10) : null;
  });
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // --- Timer Logic ---
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimer((prevTime) => prevTime + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRunning]);

  // --- Game Logic ---
  const handleCardClick = (index: number) => {
    if (isChecking || cards[index].isFlipped || cards[index].isMatched || flippedIndices.length === 2 || isGameWon) {
      return; // Ignore clicks if already checking, card is flipped/matched, or 2 cards are already selected
    }

    const newCards = [...cards];
    newCards[index].isFlipped = true;
    setCards(newCards);

    const newFlippedIndices = [...flippedIndices, index];
    setFlippedIndices(newFlippedIndices);

    // Check for match if two cards are flipped
    if (newFlippedIndices.length === 2) {
      setIsChecking(true); // Prevent further clicks
      const [firstIndex, secondIndex] = newFlippedIndices;
      if (cards[firstIndex].color === cards[secondIndex].color) {
        // Match found
        // Calculate the number of pairs that *will be* matched after this update
        const matchedPairsCount = cards.filter(card => card.isMatched).length / 2 + 1;

        setCards((prevCards) =>
          prevCards.map((card, i) =>
            i === firstIndex || i === secondIndex ? { ...card, isMatched: true } : card
          )
        );
        setFlippedIndices([]); // Reset flipped indices
        setIsChecking(false); // Allow clicks again

        // Check for game win based on the calculated count
        // (NUM_CARDS / 2) is the total number of pairs needed
        if (matchedPairsCount === NUM_CARDS / 2) {
          // Delay win handling slightly longer than flip animation
          setTimeout(() => {
            handleGameWin();
          }, FLIP_DELAY_MS + 100); // Add a small buffer
        }
      } else {
        // No match, flip back after delay
        setTimeout(() => {
          setCards((prevCards) =>
            prevCards.map((card, i) =>
              i === firstIndex || i === secondIndex ? { ...card, isFlipped: false } : card
            )
          );
          setFlippedIndices([]);
          setIsChecking(false);
        }, FLIP_DELAY_MS);
      }
    }
  };

  const handleGameWin = () => {
    setIsRunning(false); // Stop the timer
    setIsGameWon(true); // Show the win pop-up

    // Check and set high score
    const newHighScore = highScore === null || timer < highScore;
    if (newHighScore) {
        setIsNewHighScore(true);
        setHighScore(timer);
        localStorage.setItem(`memoryGameHighScore_${boothId}`, timer.toString());
    } else {
        setIsNewHighScore(false);
    }
    // Remove alerts
    // alert(`You won in ${timer} seconds!`);
    // if (newHighScore) {
    //     alert(`New High Score: ${timer} seconds!`);
    // }
  };

  // --- Reset Game Logic ---
  const resetGame = () => {
      setCards(initializeCards());
      setFlippedIndices([]);
      setTimer(0);
      setIsRunning(true);
      setIsChecking(false);
      setIsGameWon(false);
      setIsNewHighScore(false);
  };

  // Format timer for display
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  return (
    <div className="memory-game-overlay">
      <div className={`memory-game-container ${isGameWon ? 'game-won' : ''}`}>
        <button className="memory-game-close-button" onClick={onClose} disabled={isGameWon}>×</button>
        <h2>Memory Lane Challenge</h2>
        <div className="memory-game-stats">
           <span>Time: {formatTime(timer)}</span>
           <span>High Score: {highScore !== null ? formatTime(highScore) : 'N/A'}</span>
        </div>
        <div className="memory-game-grid">
          {cards.map((card, index) => (
            <div
              key={card.id}
              className={`memory-card ${card.isFlipped || card.isMatched ? 'flipped' : ''} ${card.isMatched ? 'matched' : ''} ${isGameWon ? 'no-hover' : ''}`}
              onClick={() => handleCardClick(index)}
            >
              <div className="memory-card-inner">
                <div className="memory-card-front">
                  {/* Default card back */}
                </div>
                <div className="memory-card-back" style={{ backgroundColor: card.color }}>
                  {/* Color shown when flipped */}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Win Pop-up */} 
        {isGameWon && (
          <div className="win-popup-overlay">
            <div className="win-popup-content">
              <h3>Congratulations!</h3>
              <p>You finished in {formatTime(timer)}!</p>
              {isNewHighScore ? (
                <p className="new-high-score">✨ New High Score! ✨</p>
              ) : (
                <p>Current High Score: {highScore !== null ? formatTime(highScore) : 'N/A'}</p>
              )}
              <div className="win-popup-buttons">
                  <button onClick={resetGame}>Play Again</button>
                  <button onClick={onClose}>Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MemoryGame; 