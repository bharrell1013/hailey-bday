interface Cell {
  r: number;
  c: number;
  letter: string;
}

interface WordPlacement {
  word: string;
  path: Cell[];
}

const GRID_SIZE = 7; // Reduced grid size
const DIRECTIONS = [
  { dr: 0, dc: 1 }, // Horizontal right
  { dr: 1, dc: 0 }, // Vertical down
  { dr: 1, dc: 1 }, // Diagonal down-right
  // { dr: 0, dc: -1 }, // Horizontal left - for more complexity, add later
  // { dr: -1, dc: 0 }, // Vertical up - for more complexity, add later
  // { dr: 1, dc: -1 }, // Diagonal down-left
  // { dr: -1, dc: 1 }, // Diagonal up-right
  // { dr: -1, dc: -1 }, // Diagonal up-left
];

function canPlaceWord(grid: (string | null)[][], word: string, r: number, c: number, dir: { dr: number; dc: number }): Cell[] | null {
  const path: Cell[] = [];
  for (let i = 0; i < word.length; i++) {
    const nr = r + i * dir.dr;
    const nc = c + i * dir.dc;

    if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return null; // Out of bounds
    
    // If cell is occupied, it must be by the same letter (for overlapping words)
    if (grid[nr][nc] !== null && grid[nr][nc] !== word[i]) return null; 
    
    path.push({ r: nr, c: nc, letter: word[i] });
  }
  return path;
}

function placeWordOnGrid(grid: (string | null)[][], path: Cell[]): void {
  for (const cell of path) {
    grid[cell.r][cell.c] = cell.letter;
  }
}

function getRandomLetter(): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return alphabet[Math.floor(Math.random() * alphabet.length)];
}

export const generateStrandsGrid = (words: string[]): { grid: string[][]; wordPlacements: Record<string, Cell[]>; placedWordsList: string[] } => {
  const grid: (string | null)[][] = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
  const wordPlacements: Record<string, Cell[]> = {};
  const successfullyPlacedWords: string[] = []; // Changed from placedWords: WordPlacement[]

  // Sort words by length, longest first - often easier to place
  const sortedWords = [...words].sort((a, b) => b.length - a.length);

  for (const word of sortedWords) {
    let placed = false;
    // More attempts for smaller grid:
    const attempts = GRID_SIZE * GRID_SIZE * DIRECTIONS.length * 2; 
    for (let attempt = 0; attempt < attempts; attempt++) {
      const r = Math.floor(Math.random() * GRID_SIZE);
      const c = Math.floor(Math.random() * GRID_SIZE);
      const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];

      const path = canPlaceWord(grid, word, r, c, dir);
      if (path) {
        placeWordOnGrid(grid, path);
        wordPlacements[word] = path;
        successfullyPlacedWords.push(word); // Add word string to the list
        placed = true;
        break;
      }
    }
    if (!placed) {
      console.warn(`Could not place word: "${word}". It will be excluded.`);
    }
  }

  // If very few words were placed (e.g., less than half or a minimum threshold), consider it a failure.
  // For now, we'll proceed if at least one word is placed, but ideally, we'd have a better threshold.
  if (successfullyPlacedWords.length === 0 && words.length > 0) {
    console.error("Failed to place any words on the grid.");
    // Return empty structures to indicate failure to StrandsGame
    return { grid: [], wordPlacements: {}, placedWordsList: [] };
  }

  // Fill remaining empty cells with random letters
  const finalGrid: string[][] = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(''));
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === null) {
        finalGrid[r][c] = getRandomLetter();
      } else {
        finalGrid[r][c] = grid[r][c]!;
      }
    }
  }
  
  // Update wordList in StrandsGame if some words couldn't be placed
  // For now, StrandsGame.tsx will use the initial wordList and it's up to the player to find what was placed.
  // A better approach would be to return the list of successfully placed words here.

  return { grid: finalGrid, wordPlacements, placedWordsList: successfullyPlacedWords };
}; 