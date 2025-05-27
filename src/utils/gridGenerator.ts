import { fetchExactLengthWordFromGemini } from '../services/wordService'; // Import the new service

interface Cell {
  r: number;
  c: number;
  letter: string;
}

interface WordPlacement {
  word: string;
  path: Cell[];
}

interface GapInfo {
  cells: Array<{ r: number; c: number }>;
  size: number;
}

// GRID_SIZE is now passed as a parameter, defaulting if necessary
const DEFAULT_GRID_SIZE = 7;

// Updated to orthogonal directions only for snaking paths
const ORTHOGONAL_DIRECTIONS = [
  { dr: 0, dc: 1 },  // Right
  { dr: 1, dc: 0 },  // Down
  { dr: 0, dc: -1 }, // Left
  { dr: -1, dc: 0 }  // Up
];

// The old canPlaceWord is no longer suitable for snaking paths.
// We will replace its usage with findSnakingPathRecursive.

function findSnakingPathRecursive(
  grid: (string | null)[][], // Main grid with already placed words
  word: string,
  letterIndex: number,
  r: number,
  c: number,
  pathSoFar: Cell[],
  gridSize: number
): Cell[] | null {
  // 1. Check bounds
  if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) {
    return null;
  }

  // 2. Check if cell is occupied by another word (from main grid)
  if (grid[r][c] !== null) {
    return null;
  }

  // 3. Check for self-intersection (current path for this word)
  if (pathSoFar.some(cell => cell.r === r && cell.c === c)) {
    return null;
  }

  // If we are here, (r,c) is a valid candidate for word[letterIndex]
  const currentCell: Cell = { r, c, letter: word[letterIndex] };
  const newPath = [...pathSoFar, currentCell];

  // 4. Is the word complete?
  if (letterIndex === word.length - 1) {
    return newPath; // Successfully placed the whole word
  }

  // 5. Try to place the next letter by exploring neighbors
  const shuffledOrthogonalDirections = [...ORTHOGONAL_DIRECTIONS].sort(() => Math.random() - 0.5);

  for (const dir of shuffledOrthogonalDirections) {
    const nextR = r + dir.dr;
    const nextC = c + dir.dc;
    const result = findSnakingPathRecursive(
      grid,
      word,
      letterIndex + 1,
      nextR,
      nextC,
      newPath, // Pass the path including the current cell
      gridSize
    );
    if (result) {
      return result; // Path found
    }
  }

  // 6. No path found from this cell for the rest of the word
  return null;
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

function findEmptyGaps(grid: (string | null)[][], gridSize: number): GapInfo[] {
  const gaps: GapInfo[] = [];
  const visited: boolean[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(false));

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === null && !visited[r][c]) {
        // Found an unvisited empty cell, start BFS/DFS to find the whole gap
        const currentGapCells: Array<{ r: number; c: number }> = [];
        const queue: Array<{ r: number; c: number }> = [{ r, c }];
        visited[r][c] = true;

        while (queue.length > 0) {
          const cell = queue.shift()!;
          currentGapCells.push(cell);

          ORTHOGONAL_DIRECTIONS.forEach(dir => {
            const nr = cell.r + dir.dr;
            const nc = cell.c + dir.dc;
            if (
              nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize &&
              grid[nr][nc] === null && !visited[nr][nc]
            ) {
              visited[nr][nc] = true;
              queue.push({ r: nr, c: nc });
            }
          });
        }
        if (currentGapCells.length > 0) {
          gaps.push({ cells: currentGapCells, size: currentGapCells.length });
        }
      }
    }
  }
  // Sort gaps by size, smallest first, as they might be easier to fill or critical
  return gaps.sort((a, b) => a.size - b.size);
}

// New function to count small gaps
function countSmallGaps(grid: (string | null)[][], gridSize: number, maxGapSize: number = 2): number {
  let smallGapCount = 0;
  const visited: boolean[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(false));

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === null && !visited[r][c]) {
        const currentGapCells: Array<{ r: number; c: number }> = [];
        const queue: Array<{ r: number; c: number }> = [{ r, c }];
        visited[r][c] = true;
        let gapSize = 0;

        while (queue.length > 0) {
          const cell = queue.shift()!;
          gapSize++;
          // currentGapCells.push(cell); // Not strictly needed for just counting size

          ORTHOGONAL_DIRECTIONS.forEach(dir => {
            const nr = cell.r + dir.dr;
            const nc = cell.c + dir.dc;
            if (
              nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize &&
              grid[nr][nc] === null && !visited[nr][nc]
            ) {
              visited[nr][nc] = true;
              queue.push({ r: nr, c: nc });
            }
          });
        }
        if (gapSize > 0 && gapSize <= maxGapSize) {
          smallGapCount++;
        }
      }
    }
  }
  return smallGapCount;
}

// New pathfinder constrained to a specific gap's cells
function findSnakingPathInGapRecursive(
  word: string,
  letterIndex: number,
  r: number,
  c: number,
  pathSoFar: Cell[],
  gapCells: Array<{ r: number; c: number }>,
  gridSize: number // Still useful for general structure, though path is constrained
): Cell[] | null {
  // 1. Is current cell (r,c) part of the allowed gap cells?
  if (!gapCells.some(cell => cell.r === r && cell.c === c)) {
    return null; 
  }

  // 2. Check for self-intersection within the current path attempt
  if (pathSoFar.some(cell => cell.r === r && cell.c === c)) {
    return null;
  }

  const currentCell: Cell = { r, c, letter: word[letterIndex] };
  const newPath = [...pathSoFar, currentCell];

  if (letterIndex === word.length - 1) {
    // Word complete, and since we only started in the gap & stayed in it, it must fit the gap size.
    return newPath; 
  }

  const shuffledOrthogonalDirections = [...ORTHOGONAL_DIRECTIONS].sort(() => Math.random() - 0.5);
  for (const dir of shuffledOrthogonalDirections) {
    const nextR = r + dir.dr;
    const nextC = c + dir.dc;
    const result = findSnakingPathInGapRecursive(
      word,
      letterIndex + 1,
      nextR,
      nextC,
      newPath,
      gapCells,
      gridSize
    );
    if (result) return result;
  }
  return null;
}

export const generateStrandsGrid = async (words: string[], rows: number = DEFAULT_GRID_SIZE, cols: number = DEFAULT_GRID_SIZE): Promise<{ grid: string[][] | null; wordPlacements: Record<string, Cell[]>; placedWordsList: string[]; allCellsFilled: boolean }> => {
  const gridSize = Math.min(rows, cols);
  const grid: (string | null)[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(null));
  let wordPlacements: Record<string, Cell[]> = {};
  let successfullyPlacedWords: string[] = [];
  
  const maxSnakingWordLength = Math.floor((gridSize * gridSize) / 1.5);
  const allValidGridWords = [...words]
    .filter(word => word.length >= 3 && word.length <= maxSnakingWordLength)
    .sort((a, b) => b.length - a.length);

  // Attempt to place words, prioritizing those that don't create small gaps
  for (const word of allValidGridWords) {
    if (successfullyPlacedWords.includes(word) || word.length === 0) continue;

    const allPossibleSnakingPathsForThisWord: Array<Cell[]> = [];
    for (let rStart = 0; rStart < gridSize; rStart++) {
      for (let cStart = 0; cStart < gridSize; cStart++) {
        // Check if the starting cell is available OR if it's the first letter of the word
        // This allows words to "start" on an existing letter if it matches, facilitating overlaps.
        // However, the problem statement implies words fill empty cells, so sticking to grid[rStart][cStart] === null
        if (grid[rStart][cStart] === null) {
          const pathFound = findSnakingPathRecursive(grid, word, 0, rStart, cStart, [], gridSize);
          if (pathFound) {
            allPossibleSnakingPathsForThisWord.push(pathFound);
          }
        }
      }
    }

    if (allPossibleSnakingPathsForThisWord.length > 0) {
      let bestPath: Cell[] | null = null;
      let minSmallGapsCreated = Infinity;
      // bestPathLeadsToZeroSmallGaps will track if we found a path for the current word that creates no small gaps.
      let bestPathLeadsToZeroSmallGaps = false;

      // Shuffle paths to ensure variety if multiple "best" paths exist
      const shuffledPaths = [...allPossibleSnakingPathsForThisWord].sort(() => Math.random() - 0.5);

      for (const currentPath of shuffledPaths) {
        // Create a temporary grid to simulate placement
        const tempGrid = grid.map(row => [...row]);
        placeWordOnGrid(tempGrid, currentPath);
        
        const smallGapsCreated = countSmallGaps(tempGrid, gridSize, 2);

        if (smallGapsCreated === 0) {
          // This is an ideal path, creates no small gaps.
          minSmallGapsCreated = 0;
          bestPath = currentPath;
          bestPathLeadsToZeroSmallGaps = true;
          break; // Found an ideal path, no need to check others for this word.
        } else if (!bestPathLeadsToZeroSmallGaps && smallGapsCreated < minSmallGapsCreated) {
          // If we haven't found a zero-gap path yet,
          // and this path is better than previous non-zero-gap paths.
          minSmallGapsCreated = smallGapsCreated;
          bestPath = currentPath;
          // bestPathLeadsToZeroSmallGaps remains false
        }
      }
      
      // Decision time: Only place the word if its chosen path creates zero small gaps.
      if (bestPath && bestPathLeadsToZeroSmallGaps) {
        placeWordOnGrid(grid, bestPath); // Place on the actual grid
        wordPlacements[word] = bestPath;
        successfullyPlacedWords.push(word);
      } else if (bestPath && !bestPathLeadsToZeroSmallGaps) {
        // All paths for this word created small gaps. We found the 'least bad' (minSmallGapsCreated),
        // but per the new strategy, we skip placing it.
        console.log(`Skipping word '${word}' as all its paths would create small gap(s). The best option would have created ${minSmallGapsCreated} small gap(s).`);
      }
      // If bestPath is null (no paths found), the word is implicitly skipped.
    }
  }

  console.log("Initial placement phase complete. Checking for gaps...");
  const emptyGaps = findEmptyGaps(grid, gridSize);
  let filledCellsCountAfterFirstPass = 0;
  grid.forEach(row => row.forEach(cell => { if (cell !== null) filledCellsCountAfterFirstPass++; }));
  console.log(`Found ${emptyGaps.length} empty gaps. Total cells: ${gridSize*gridSize}, Filled: ${filledCellsCountAfterFirstPass}`);

  if (emptyGaps.length > 0 && filledCellsCountAfterFirstPass < gridSize * gridSize) {
    console.log("Attempting to fill gaps...");
    const themeForGapFill = words.length > 0 ? words[0] : "general"; // Crude way to get a theme hint

    for (const gap of emptyGaps) {
      if (gap.size < 3) { // Only try to fill gaps of size 3 or more, as per word length rules
        console.log(`Skipping gap of size ${gap.size} as it's too small.`);
        continue;
      }
      console.log(`Attempting to fill gap of size ${gap.size} with cells:`, gap.cells.map(c => `(${c.r},${c.c})`).join(', '));
      const gapWord = await fetchExactLengthWordFromGemini(themeForGapFill, gap.size);

      if (gapWord) {
        console.log(`Gemini suggested '${gapWord}' for gap of size ${gap.size}`);
        let placedGapWord = false;
        // Try starting the path from each cell within the gap
        for (const startCell of gap.cells) {
            const pathInGap = findSnakingPathInGapRecursive(gapWord, 0, startCell.r, startCell.c, [], gap.cells, gridSize);
            if (pathInGap) {
                console.log(`Found path for gap word '${gapWord}' in gap of size ${gap.size}`);
                placeWordOnGrid(grid, pathInGap); // placeWordOnGrid just updates the main grid
                wordPlacements[gapWord] = pathInGap;
                successfullyPlacedWords.push(gapWord); // Add to game words
                placedGapWord = true;
                break; // Gap filled
            }
        }
        if (!placedGapWord) {
            console.warn(`Could not place suggested word '${gapWord}' in gap of size ${gap.size}`);
        }
      } else {
        console.warn(`Could not get a word from Gemini for gap of size ${gap.size}`);
      }
      // Check if grid is full after attempting to fill this gap, to potentially break early
      let currentFilled = 0; grid.forEach(r => r.forEach(c => { if (c !== null) currentFilled++; }));
      if (currentFilled === gridSize * gridSize) {
        console.log("Grid filled after gap fill attempt!");
        break;
      }
    }
  }

  let allCellsFilled = false; // Recalculate at the very end
  const finalGrid: string[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(''));
  let finalFilledCellCount = 0;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] !== null) {
        finalGrid[r][c] = grid[r][c]!;
        finalFilledCellCount++;
      } else {
        finalGrid[r][c] = ''; 
      }
    }
  }
  allCellsFilled = finalFilledCellCount === gridSize * gridSize;

  if (successfullyPlacedWords.length === 0 && allValidGridWords.length > 0) {
    console.error("Failed to place ANY words on the grid.");
    // Return a clearly invalid state or throw
    return { grid: null, wordPlacements: {}, placedWordsList: [], allCellsFilled: false };
  }
  
  if (!allCellsFilled) {
    console.warn(`Grid generation did not fill all cells. Target: ${gridSize*gridSize}, Filled: ${finalFilledCellCount}`);
  }

  return { grid: finalGrid, wordPlacements, placedWordsList: successfullyPlacedWords, allCellsFilled };
}; 