import React, { useState, useEffect } from 'react';
import ThemeInput from './ThemeInput';
import LetterGrid from './LetterGrid';
import { fetchThemedWords } from '../../../services/wordService';
import { generateStrandsGrid } from '../../../utils/gridGenerator';
import './strandsGame.css';

interface StrandsGameProps {
  boothId: string;
  onClose: () => void;
}

interface Cell {
  r: number;
  c: number;
  letter: string;
}

interface WordPlacement {
    word: string;
    path: Cell[];
}

const StrandsGame: React.FC<StrandsGameProps> = ({ boothId, onClose }) => {
  const [theme, setTheme] = useState<string>('');
  const [wordList, setWordList] = useState<string[]>([]);
  const [grid, setGrid] = useState<string[][]>([]);
  const [wordPlacements, setWordPlacements] = useState<Record<string, Cell[]>>({});
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [selectedLetters, setSelectedLetters] = useState<Cell[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [gameStarted, setGameStarted] = useState<boolean>(false);

  // Hint System State
  const [nonThemeWordsFound, setNonThemeWordsFound] = useState<string[]>([]);
  const [hintsAvailable, setHintsAvailable] = useState<number>(0);
  const [hintedWordDetails, setHintedWordDetails] = useState<null | { word: string; cells: Cell[]; fullyRevealed: boolean }>(null);

  const handleThemeSubmit = async (submittedTheme: string) => {
    if (!submittedTheme.trim()) {
      setErrorMessage('Please enter a theme.');
      return;
    }
    setTheme(submittedTheme);
    setIsLoading(true);
    setErrorMessage(null);
    setWordList([]);
    setGrid([]);
    setFoundWords([]);
    setSelectedLetters([]);
    // Reset hint states
    setNonThemeWordsFound([]);
    setHintsAvailable(0);
    setHintedWordDetails(null);
    setWordPlacements({});

    try {
      const wordsFromAPI = await fetchThemedWords(submittedTheme, 4); // Renamed for clarity
      if (wordsFromAPI.length < 2) { 
        setErrorMessage(`Not enough words found for \"${submittedTheme}\" to attempt grid generation. Try a different theme.`);
        setWordList([]);
        setGrid([]); // Ensure grid is also cleared
        setGameStarted(false); // Ensure game doesn't start
        setIsLoading(false);
        return;
      } 

      const { grid: newGrid, wordPlacements: newPlacements, placedWordsList: newPlacedWords } = generateStrandsGrid(wordsFromAPI);

      if (newPlacedWords.length < 2) { // Check if enough words were PLACED (e.g., at least 2)
        setErrorMessage(`Could not generate a good grid for \"${submittedTheme}\". Please try a different theme or try again.`);
        setWordList([]);
        setGrid([]);
        setGameStarted(false);
      } else {
        setWordList(newPlacedWords); // Use the list of successfully placed words
        setGrid(newGrid);
        setWordPlacements(newPlacements);
        setGameStarted(true);
      }
    } catch (error) {
      console.error('Error fetching words:', error);
      setErrorMessage('Failed to fetch words. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLetterSelect = (cell: Cell) => {
    setSelectedLetters(prev => {
        const alreadySelected = prev.find(s => s.r === cell.r && s.c === cell.c);
        if (alreadySelected) {
            return prev.filter(s => !(s.r === cell.r && s.c === cell.c)); 
        }
        return [...prev, cell];
    });
  };

  const submitSelectedWord = () => {
    const selectedWord = selectedLetters.map(c => c.letter).join('');
    if (wordList.includes(selectedWord) && !foundWords.includes(selectedWord)) {
      setFoundWords(prev => [...prev, selectedWord]);
      // If the found word was the hinted word, clear the hint
      if (hintedWordDetails && hintedWordDetails.word === selectedWord) {
        setHintedWordDetails(null);
      }
    } else if (!wordList.includes(selectedWord) && selectedWord.length >= 4 && !nonThemeWordsFound.includes(selectedWord)) {
      // Valid non-theme word (4+ letters, not already found)
      setNonThemeWordsFound(prev => {
        const newNonThemeWords = [...prev, selectedWord];
        if (newNonThemeWords.length % 3 === 0) {
          setHintsAvailable(h => h + 1);
        }
        return newNonThemeWords;
      });
    }
    setSelectedLetters([]); 
  };

  const handleHintRequest = () => {
    if (hintsAvailable <= 0) return;

    if (!hintedWordDetails) { // No active hint, so provide a new one
      const unfoundThemeWords = wordList.filter(w => !foundWords.includes(w));
      if (unfoundThemeWords.length === 0) return; // All words found

      const wordToHint = unfoundThemeWords[Math.floor(Math.random() * unfoundThemeWords.length)];
      const placement = wordPlacements[wordToHint];

      if (placement) {
        // For the initial hint, shuffle the letters' order to not give it away directly
        const shuffledCells = [...placement].sort(() => Math.random() - 0.5);
        setHintedWordDetails({ word: wordToHint, cells: shuffledCells, fullyRevealed: false });
        setHintsAvailable(h => h - 1);
      }
    } else if (hintedWordDetails && !hintedWordDetails.fullyRevealed) { // Active hint, reveal its path
      const placement = wordPlacements[hintedWordDetails.word];
      if (placement) {
        setHintedWordDetails({ ...hintedWordDetails, cells: placement, fullyRevealed: true });
        setHintsAvailable(h => h - 1);
      }
    }
  };

  useEffect(() => {
    if (wordList.length > 0 && foundWords.length === wordList.length && gameStarted) {
      setErrorMessage(`Congratulations! You found all the words for the theme: "${theme}"!`);
    }
  }, [foundWords, wordList, theme, gameStarted]);

  return (
    <div className="strands-game-container">
      <div className="strands-game-popup">
        <h2>Mimikyu's Word Wonders!</h2>
        {!gameStarted || isLoading ? (
          <ThemeInput onSubmit={handleThemeSubmit} isLoading={isLoading} />
        ) : (
          <>
            <h3>Theme: {theme}</h3>
            <p>Find {wordList.length - foundWords.length} more word(s).</p>
            <LetterGrid
              grid={grid}
              onLetterSelect={handleLetterSelect}
              selectedLetters={selectedLetters}
              hintedCells={hintedWordDetails?.cells || []}
              isHintFullyRevealed={hintedWordDetails?.fullyRevealed || false}
            />
            {selectedLetters.length > 0 && (
                <button onClick={submitSelectedWord} className="strands-submit-word-button">
                    Submit Word: {selectedLetters.map(c => c.letter).join('')}
                </button>
            )}
            <div>
                <h4>Found Words:</h4>
                {foundWords.length > 0 ? (
                    <ul>
                        {foundWords.map(word => <li key={word}>{word}</li>)}
                    </ul>
                ) : (
                    <p>(None yet)</p>
                )}
            </div>
            <div className="strands-hint-section">
              <p>Hints Available: {hintsAvailable}</p>
              <button 
                onClick={handleHintRequest} 
                disabled={hintsAvailable === 0 || (hintedWordDetails !== null && hintedWordDetails.fullyRevealed)}
                className="strands-hint-button"
              >
                {hintedWordDetails && !hintedWordDetails.fullyRevealed ? 'Reveal Hinted Word Path' : 'Get Hint'}
              </button>
              {hintedWordDetails && (
                <p className="strands-hint-active-message">
                  Hint active for: {hintedWordDetails.word} (Press button again to reveal full path if you have hints)
                </p>
              )}
            </div>
          </>
        )}
        {errorMessage && <p className="strands-error-message">{errorMessage}</p>}
        <button onClick={onClose} className="strands-close-button">Close Game</button>
      </div>
    </div>
  );
};

export default StrandsGame; 