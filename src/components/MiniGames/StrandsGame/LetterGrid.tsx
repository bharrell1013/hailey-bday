import React from 'react';

interface Cell {
  r: number;
  c: number;
  letter: string;
}

interface LetterGridProps {
  grid: string[][];
  onLetterSelect: (cell: Cell) => void;
  selectedLetters: Cell[];
  // foundWordPaths?: Cell[][]; // For highlighting found words
  hintedCells: Cell[];
  isHintFullyRevealed: boolean;
  foundWordCells: Cell[];
}

const LetterGrid: React.FC<LetterGridProps> = ({ grid, onLetterSelect, selectedLetters, hintedCells, isHintFullyRevealed, foundWordCells }) => {
  if (!grid || grid.length === 0) {
    return <p>Loading grid...</p>;
  }

  const handleCellClick = (letter: string, r_idx: number, c_idx: number) => {
    onLetterSelect({ letter, r: r_idx, c: c_idx });
  };

  const numCols = grid[0]?.length || 0;
  const gridStyle = { gridTemplateColumns: `repeat(${numCols}, 40px)` };

  return (
    <div className="letter-grid" style={gridStyle}>
      {grid.map((row, r_idx) => (
        <div key={r_idx} className="grid-row">
          {row.map((letter, c_idx) => {
            const isSelected = selectedLetters.some(cell => cell.r === r_idx && cell.c === c_idx);
            // const isFound = foundWordPaths?.some(path => path.some(cell => cell.r === r_idx && cell.c === c_idx));
            const isHinted = hintedCells.some(cell => cell.r === r_idx && cell.c === c_idx);
            const isFound = foundWordCells.some(cell => cell.r === r_idx && cell.c === c_idx);
            
            let cellClassName = 'grid-cell';
            if (isFound) {
              cellClassName += ' found';
            } else if (isSelected) {
              cellClassName += ' selected';
            }
            if (isHinted && !isFound) {
              if (isHintFullyRevealed) {
                cellClassName += ' hinted-fully-revealed';
                // Optionally, find the order in the hint path to apply numbered styles
                const hintOrder = hintedCells.findIndex(cell => cell.r === r_idx && cell.c === c_idx);
                if (hintOrder !== -1) {
                  // cellClassName += ` hint-order-${hintOrder + 1}` // If you want to style by order
                }
              } else {
                cellClassName += ' hinted';
              }
            }
            // Add more classes for found words later if needed
            return (
              <button
                key={`${r_idx}-${c_idx}`}
                className={cellClassName}
                onClick={() => handleCellClick(letter, r_idx, c_idx)}
                disabled={isFound}
              >
                {letter}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default LetterGrid; 