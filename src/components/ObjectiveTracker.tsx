import React from 'react';
import { useGame } from '../contexts/GameContext';
import { booths, junimoDefinitions } from '../data/gameData';
import './ObjectiveTracker.css';

const ObjectiveTracker: React.FC = () => {
  const { boothStates, junimosFound, activeMiniGame } = useGame();

  // TEMPORARY DEBUGGING:
  console.log('[ObjectiveTracker] activeMiniGame:', activeMiniGame);
  console.log('[ObjectiveTracker] boothStates:', JSON.stringify(boothStates)); // Log the whole boothStates

  if (activeMiniGame) {
    return null;
  }

  // Filter for actual minigame booths by checking miniGameType and excluding 'placeholder'
  const minigameBooths = Object.values(booths).filter(
    booth => booth.miniGameType && booth.miniGameType !== 'placeholder'
  );
  const completedMinigames = minigameBooths.filter(booth => boothStates[booth.id]?.gamePlayed).length;
  const totalMinigames = minigameBooths.length;

  // TEMPORARY DEBUGGING:
  console.log(`[ObjectiveTracker] Calculated completedMinigames: ${completedMinigames} / ${totalMinigames}`);

  const totalJunimos = junimoDefinitions.length;

  return (
    <div className="objective-tracker-container">
      <div className="tracker-section minigame-tracker">
        <h4 className="tracker-title">Minigames</h4>
        <div className="tracker-content">
          {minigameBooths.map((booth) => {
            const isCompleted = boothStates[booth.id]?.gamePlayed || false;
            return (
              <div key={booth.id} className={`objective-item ${isCompleted ? 'completed' : ''}`}>
                <span className="objective-icon">{isCompleted ? '⭐' : '🔲'}</span>
                {/* Displaying booth name might make it too cluttered, consider icons or just count */}
                {/* <span className="objective-name">{booth.name}</span> */}
              </div>
            );
          })}
        </div>
        <p className="tracker-count">{completedMinigames} / {totalMinigames}</p>
      </div>

      <div className="tracker-section junimo-tracker">
        <h4 className="tracker-title">Junimos</h4>
        <div className="tracker-content">
          {junimoDefinitions.map((junimo) => {
            const isFound = junimosFound.includes(junimo.id);
            return (
              <div key={junimo.id} className={`objective-item ${isFound ? 'completed' : ''}`}>
                <span className="objective-icon">
                  {isFound ? (
                    <img src={process.env.PUBLIC_URL + junimo.image} alt={junimo.name} className="junimo-sprite found" />
                  ) : (
                    <span className="junimo-sprite placeholder">?</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        <p className="tracker-count">{junimosFound.length} / {totalJunimos}</p>
      </div>
    </div>
  );
};

export default ObjectiveTracker; 