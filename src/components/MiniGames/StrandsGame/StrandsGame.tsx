import React, { useState, useEffect } from 'react';
import ThemeInput from './ThemeInput';
import LetterGrid from './LetterGrid';
import { fetchThemedWords } from '../../../services/wordService';
import { generateStrandsGrid } from '../../../utils/gridGenerator';
import { useGame } from '../../../contexts/GameContext';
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

const GRID_ROWS = 7;
const GRID_COLS = 7;
const MIN_WORD_LENGTH = 3;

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
  const [spangram, setSpangram] = useState<string>(''); // Assuming one spangram for now
  const [foundWordCells, setFoundWordCells] = useState<Cell[]>([]); // To store cells of all found words
  const [gameWon, setGameWon] = useState<boolean>(false); // Track if game has been won

  // Hint System State
  const [nonThemeWordsFound, setNonThemeWordsFound] = useState<string[]>([]);
  const [hintsAvailable, setHintsAvailable] = useState<number>(0);
  const [hintedWordDetails, setHintedWordDetails] = useState<null | { word: string; cells: Cell[]; fullyRevealed: boolean }>(null);

  const { updateBoothState } = useGame(); // Correctly get updateBoothState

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
    setNonThemeWordsFound([]);
    setHintsAvailable(0);
    setHintedWordDetails(null);
    setWordPlacements({});
    setGameStarted(false);
    setFoundWordCells([]);
    setGameWon(false); // Reset game won state

    try {
      const wordsFromService = await fetchThemedWords(submittedTheme, 30, {rows: GRID_ROWS, cols: GRID_COLS});

      if (!wordsFromService || wordsFromService.length < 5) {
        setErrorMessage(`Could not fetch enough words for the theme "${submittedTheme}". Please try a different theme or check your connection.`);
        setIsLoading(false);
        setGameStarted(false);
        return;
      }

      console.log(`Attempting to generate grid with ${wordsFromService.length} words:`, wordsFromService);
      const gridSolution = await generateStrandsGrid(wordsFromService, GRID_ROWS, GRID_COLS);
      
      if (!gridSolution || !gridSolution.allCellsFilled || !gridSolution.grid || gridSolution.placedWordsList.length < 2 ) {
        let specificError = "Could not generate a valid Strands puzzle with the theme using the generated words. All letters must form words.";
        if (gridSolution && gridSolution.placedWordsList && gridSolution.placedWordsList.length < 2 && gridSolution.grid) {
            specificError = `Not enough words could be placed on the grid for "${submittedTheme}" from the available word list. Try a different theme.`;
        } else if (gridSolution && gridSolution.grid && !gridSolution.allCellsFilled) {
            specificError = `Could not completely fill the grid with words for "${submittedTheme}". Please try a different theme or refresh.`;
        } else if (!gridSolution || !gridSolution.grid) {
            specificError = `No grid could be generated for "${submittedTheme}" from the available word list. Try a different theme.`;
        }
        setErrorMessage(specificError);
        setWordList([]);
        setGrid([]);
        setGameStarted(false);
      } else {
        console.log("Successfully generated grid locally:", gridSolution);
        setWordList(gridSolution.placedWordsList); 
        setGrid(gridSolution.grid);
        setWordPlacements(gridSolution.wordPlacements);
        setGameStarted(true);
        // Spangram logic can be complex; for now, we assume it's one of the placed words or derived separately.
      }
    } catch (error) {
      console.error('Error during theme submission or grid generation:', error);
      setErrorMessage('Failed to generate puzzle. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLetterSelect = (cell: Cell) => {
    // Prevent selecting letters that are already part of a found word
    const isAlreadyFound = foundWordCells.some(foundCell => foundCell.r === cell.r && foundCell.c === cell.c);
    if (isAlreadyFound) {
      return; // Do not select if part of a found word
    }

    setSelectedLetters(prev => {
        const alreadySelected = prev.find(s => s.r === cell.r && s.c === cell.c);
        if (alreadySelected) {
            return prev.filter(s => !(s.r === cell.r && s.c === cell.c)); 
        }
        return [...prev, cell];
    });
  };

  const submitSelectedWord = () => {
    const selectedWord = selectedLetters.map(c => c.letter).join('').toUpperCase(); // Standardize to uppercase
    const currentWordList = wordList.map(w => w.toUpperCase()); // Standardize to uppercase for comparison

    if (currentWordList.includes(selectedWord) && !foundWords.includes(selectedWord)) {
      setFoundWords(prev => [...prev, selectedWord]);
      
      // Add cells of the found word to foundWordCells
      const placement = wordPlacements[selectedWord] || wordPlacements[selectedWord.toLowerCase()] || Object.values(wordPlacements).find(p => p.map(c => c.letter).join('').toUpperCase() === selectedWord);

      if (placement) {
        setFoundWordCells(prevCells => [...prevCells, ...placement]);
      }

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
    if (wordList.length > 0 && foundWords.length === wordList.length && gameStarted && !gameWon) {
      setErrorMessage(`Congratulations! You found all the words for the theme: "${theme}"!`);
      updateBoothState(boothId, { gamePlayed: true }); // Correctly update booth state
      setGameWon(true); // Set game as won to prevent multiple calls
    }
  }, [foundWords, wordList, theme, gameStarted, boothId, updateBoothState, gameWon]);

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
              foundWordCells={foundWordCells} // Pass down found word cells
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
        {gameWon && <p className="strands-success-message">You've mastered Mimikyu's Word Wonders! Well done!</p>}
        <button onClick={onClose} className="strands-close-button">Close Game</button>
      </div>
    </div>
  );
};

export default StrandsGame; 