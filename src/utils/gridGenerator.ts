interface Cell {
  r: number;
  c: number;
  letter: string;
}

interface WordPlacement {
  word: string;
  path: Cell[];
}

// GRID_SIZE is now passed as a parameter, defaulting if necessary
const DEFAULT_GRID_SIZE = 5;

const DIRECTIONS = [
  { dr: 0, dc: 1 },  // Horizontal right
  { dr: 1, dc: 0 },  // Vertical down
  { dr: 1, dc: 1 },  // Diagonal down-right
  { dr: 0, dc: -1 }, // Horizontal left
  { dr: -1, dc: 0 }, // Vertical up
  { dr: 1, dc: -1 }, // Diagonal down-left
  { dr: -1, dc: 1 }, // Diagonal up-right
  { dr: -1, dc: -1 },// Diagonal up-left
];

function canPlaceWord(grid: (string | null)[][], word: string, r: number, c: number, dir: { dr: number; dc: number }, gridSize: number): Cell[] | null {
  const path: Cell[] = [];
  for (let i = 0; i < word.length; i++) {
    const nr = r + i * dir.dr;
    const nc = c + i * dir.dc;

    if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) return null; // Out of bounds
    
    // If the cell is already occupied by any letter, we can't place our current word's letter here.
    // This enforces that a letter cell cannot be shared between words.
    if (grid[nr][nc] !== null) return null; 
    
    path.push({ r: nr, c: nc, letter: word[i] });
  }
  return path;
}

function placeWordOnGrid(grid: (string | null)[][], path: Cell[]): void {
  for (const cell of path) {
    grid[cell.r][cell.c] = cell.letter;
  }
}

// getRandomLetter is not used if we require full coverage by words.
// function getRandomLetter(): string {
//   const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
//   return alphabet[Math.floor(Math.random() * alphabet.length)];
// }

export const generateStrandsGrid = (words: string[], rows: number = DEFAULT_GRID_SIZE, cols: number = DEFAULT_GRID_SIZE): { grid: string[][] | null; wordPlacements: Record<string, Cell[]>; placedWordsList: string[]; allCellsFilled: boolean } => {
  const gridSize = Math.min(rows, cols);
  const grid: (string | null)[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(null));
  const wordPlacements: Record<string, Cell[]> = {};
  const successfullyPlacedWords: string[] = [];
  
  // Filter words that are too long for the grid and sort them by length for the first pass.
  const allValidGridWords = [...words].filter(word => word.length <= gridSize).sort((a, b) => b.length - a.length);

  const MAX_PLACEMENT_PASSES = 3; // Can be increased if necessary

  for (let pass = 0; pass < MAX_PLACEMENT_PASSES; pass++) {
    let placedAnyWordInThisPass = false;
    let lastPlacedDirectionInPass: { dr: number; dc: number } | null = null;

    // Determine the list of words to attempt in THIS specific pass.
    // These are all original valid words that haven't been successfully placed yet.
    let wordsToAttemptInThisSpecificPass = allValidGridWords.filter(w => !successfullyPlacedWords.includes(w));

    if (wordsToAttemptInThisSpecificPass.length === 0) {
      break; // No more words left to try globally.
    }

    if (pass === 0) {
      // For the first pass, wordsToAttemptInThisSpecificPass is already sorted by length (longest first).
      // No additional shuffle at the list level for this pass.
    } else {
      // For subsequent passes, shuffle the list of remaining words.
      // This introduces randomness in the order of attempts, including different lengths.
      for (let i = wordsToAttemptInThisSpecificPass.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [wordsToAttemptInThisSpecificPass[i], wordsToAttemptInThisSpecificPass[j]] = [wordsToAttemptInThisSpecificPass[j], wordsToAttemptInThisSpecificPass[i]];
      }
    }
    
    for (const word of wordsToAttemptInThisSpecificPass) {
      // Note: word is from a list that has already been filtered for !successfullyPlacedWords.includes(word)
      const candidatePlacements: Array<{ path: Cell[]; dir: { dr: number; dc: number } }> = [];
      const shuffledDirections = [...DIRECTIONS].sort(() => Math.random() - 0.5);

      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          for (const dir of shuffledDirections) {
            const currentPath = canPlaceWord(grid, word, r, c, dir, gridSize);
            if (currentPath) {
              candidatePlacements.push({ path: currentPath, dir: dir });
            }
          }
        }
      }

      let chosenPlacement: { path: Cell[]; dir: { dr: number; dc: number } } | null = null;

      if (candidatePlacements.length > 0) {
        if (candidatePlacements.length === 1) {
          chosenPlacement = candidatePlacements[0];
        } else {
          if (lastPlacedDirectionInPass) {
            const differentDirectionPlacements = candidatePlacements.filter(p =>
              p.dir.dr !== lastPlacedDirectionInPass!.dr || p.dir.dc !== lastPlacedDirectionInPass!.dc
            );
            if (differentDirectionPlacements.length > 0) {
              chosenPlacement = differentDirectionPlacements[Math.floor(Math.random() * differentDirectionPlacements.length)];
            } else {
              chosenPlacement = candidatePlacements[Math.floor(Math.random() * candidatePlacements.length)];
            }
          } else {
            chosenPlacement = candidatePlacements[Math.floor(Math.random() * candidatePlacements.length)];
          }
        }
      }

      if (chosenPlacement) {
        placeWordOnGrid(grid, chosenPlacement.path);
        wordPlacements[word] = chosenPlacement.path;
        successfullyPlacedWords.push(word);
        placedAnyWordInThisPass = true;
        lastPlacedDirectionInPass = chosenPlacement.dir;
      }
      // No need to collect unplaced words here for the next pass's list generation,
      // as it's rebuilt from allValidGridWords and successfullyPlacedWords.
    }

    // Check for early exit conditions
    if (!placedAnyWordInThisPass && pass > 0) {
      // If a pass (other than the first) doesn't place any new word, further passes are unlikely to help.
      break;
    }

    let filledCellCount = 0;
    for (let r_idx = 0; r_idx < gridSize; r_idx++) {
      for (let c_idx = 0; c_idx < gridSize; c_idx++) {
        if (grid[r_idx][c_idx] !== null) {
          filledCellCount++;
        }
      }
    }
    if (filledCellCount === gridSize * gridSize) {
      break; // Grid is full.
    }
  }

  let allCellsFilled = true;
  const finalGrid: string[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(''));
  let filledCellCount = 0;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === null) {
        finalGrid[r][c] = ''; // Represent empty cells, Strands doesn't fill with random letters
      } else {
        finalGrid[r][c] = grid[r][c]!;
        filledCellCount++;
      }
    }
  }

  allCellsFilled = filledCellCount === gridSize * gridSize;

  if (successfullyPlacedWords.length === 0 && words.length > 0) {
    console.error("Failed to place ANY words on the grid.");
    return { grid: null, wordPlacements: {}, placedWordsList: [], allCellsFilled: false };
  }
  
  if (!allCellsFilled) {
    console.warn(`Grid generation did not fill all cells with words. Placed ${successfullyPlacedWords.length} words. Cells filled: ${filledCellCount}/${gridSize*gridSize}`);
  }

  return { grid: finalGrid, wordPlacements, placedWordsList: successfullyPlacedWords, allCellsFilled };
}; 