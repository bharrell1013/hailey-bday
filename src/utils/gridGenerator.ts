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
  const gridSize = Math.min(rows, cols); // Assuming square part for now, or adapt logic for rectangular
  // If truly rectangular, `canPlaceWord` and loops need to use `rows` and `cols` separately.
  // For Strands, it's usually square.

  const grid: (string | null)[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(null));
  const wordPlacements: Record<string, Cell[]> = {};
  const successfullyPlacedWords: string[] = [];
  
  // Filter words that are too long for the grid in any direction
  const validWords = [...words].filter(word => word.length <= gridSize);
  const sortedWords = validWords.sort((a, b) => b.length - a.length); 

  const MAX_PLACEMENT_PASSES = 3; 
  let wordsToConsider = [...sortedWords]; // Start with sorted words for the first pass

  for (let pass = 0; pass < MAX_PLACEMENT_PASSES; pass++) {
    let placedInThisPass = false;
    // For passes after the first, shuffle the remaining words to try different combinations
    if (pass > 0) {
      wordsToConsider = wordsToConsider.filter(word => !successfullyPlacedWords.includes(word));
      // Simple shuffle algorithm (Fisher-Yates)
      for (let i = wordsToConsider.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [wordsToConsider[i], wordsToConsider[j]] = [wordsToConsider[j], wordsToConsider[i]];
      }
    }
    
    const currentPassAttemptList = wordsToConsider.filter(word => !successfullyPlacedWords.includes(word));
    let unplacedFromThisPass: string[] = [];

    if (currentPassAttemptList.length === 0) break;

    for (const word of currentPassAttemptList) {
      let bestPathForWord: Cell[] | null = null;
      let maxEmptyCellsCovered = -1; // Renamed from bestPathPrimaryMetric for clarity

      // Shuffle directions for each word to introduce randomness
      const shuffledDirections = [...DIRECTIONS].sort(() => Math.random() - 0.5);

      // Systematic search for placement for the current word
      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          for (const dir of shuffledDirections) { // Use shuffled directions
            const currentPath = canPlaceWord(grid, word, r, c, dir, gridSize);

            if (currentPath) {
              // Since canPlaceWord now ensures all cells in path are null,
              // emptyCellsCovered will always be equal to currentPath.length (i.e., word.length)
              // No need to recalculate emptyCellsCovered or overlaps here.
              const emptyCellsCoveredByThisPath = currentPath.length;

              // Simplified Heuristic: Maximize empty cells covered.
              // (No overlaps are possible due to the new canPlaceWord logic)
              if (bestPathForWord === null || emptyCellsCoveredByThisPath > maxEmptyCellsCovered) {
                maxEmptyCellsCovered = emptyCellsCoveredByThisPath;
                bestPathForWord = currentPath;
              }
            }
          }
        }
      }

      if (bestPathForWord) {
        placeWordOnGrid(grid, bestPathForWord);
        wordPlacements[word] = bestPathForWord;
        successfullyPlacedWords.push(word);
        placedInThisPass = true;
      } else {
        unplacedFromThisPass.push(word); // Collect words not placed in this iteration of the pass
      }
    }
    wordsToConsider = unplacedFromThisPass; // Next pass will consider words not placed in this one

    if (!placedInThisPass && pass > 0) break; 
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