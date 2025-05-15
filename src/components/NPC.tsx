import React, { useState, useEffect } from 'react';
import { useGame } from '../contexts/GameContext';
import { useDialogue } from '../contexts/DialogueContext';
import { characters } from '../data/gameData';

type NPCProps = {
  characterId: string;
  position: { x: number; y: number };
  onInteract?: () => void;
  styleProps?: React.CSSProperties;
};

// Distance at which player can interact with NPC
const INTERACTION_DISTANCE = 80;

const NPC: React.FC<NPCProps> = ({ characterId, position, onInteract, styleProps }) => {
  const { playerPosition } = useGame();
  const { showDialogue } = useDialogue();
  const [imageLoaded, setImageLoaded] = useState(false);
  
  // Get character data
  const character = characters[characterId];
  
  // Try to load the character sprite - must come before any conditional returns
  useEffect(() => {
    // Skip if no character
    if (!character) return;
    
    // Check if the sprite file exists
    const img = new Image();
    let spriteFile = '';
    
    try {
      // This might throw an error if the file doesn't exist
      spriteFile = require(`../assets/sprites/${character.spriteFile}`);
      img.src = spriteFile;
      
      img.onload = () => {
        setImageLoaded(true);
      };
      
      img.onerror = () => {
        setImageLoaded(false);
      };
    } catch (error) {
      setImageLoaded(false);
    }
    
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [character]);

  // If character not found, log warning and return null
  if (!character) {
    console.warn(`Character with ID ${characterId} not found`);
    return null;
  }
  
  // Calculate distance between player and NPC
  const getDistance = () => {
    const dx = playerPosition.x - position.x;
    const dy = playerPosition.y - position.y;
    return Math.sqrt(dx * dx + dy * dy);
  };
  
  // Check if player is close enough to interact
  const isPlayerClose = getDistance() < INTERACTION_DISTANCE;
  
  // Handle interaction with NPC
  const handleClick = () => {
    if (isPlayerClose) {
      // Show the NPC's greeting dialogue
      if (character.dialogues.greeting) {
        showDialogue(character.name, character.dialogues.greeting);
      }
      
      // Call additional interaction callback if provided
      if (onInteract) {
        onInteract();
      }
    }
  };

  // Placeholder NPC colors based on character ID
  const getCharacterColor = () => {
    // Generate a pseudorandom color based on character ID
    let hash = 0;
    for (let i = 0; i < character.id.length; i++) {
      hash = character.id.charCodeAt(i) + ((hash << 5) - hash);
    }

    const c = (hash & 0x00FFFFFF)
      .toString(16)
      .toUpperCase()
      .padStart(6, '0');
    
    return `#${c}`;
  };

  // Try to get the sprite image path safely
  const getSpriteImage = () => {
    try {
      return require(`../assets/sprites/${character.spriteFile}`);
    } catch (error) {
      return null;
    }
  };
  
  const spriteImage = getSpriteImage();
  
  return (
    <div 
      className="npc"
      onClick={handleClick}
      style={{
        position: 'absolute',
        top: `${position.y}px`,
        left: `${position.x}px`,
        width: '48px',
        height: '64px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        cursor: isPlayerClose ? 'pointer' : 'default',
        zIndex: 5,
        ...(imageLoaded && spriteImage ? {
          backgroundImage: `url(${spriteImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        } : {}),
        ...styleProps,
      }}
    >
      {/* Fallback NPC representation when sprite is not available */}
      {(!imageLoaded || !spriteImage) && (
        <div style={{
          width: '100%',
          height: '100%',
          backgroundColor: getCharacterColor(),
          borderRadius: '50% 50% 0 0',
          position: 'relative',
          border: '2px solid rgba(0,0,0,0.3)',
          boxSizing: 'border-box',
        }}>
          {/* Simple face for the placeholder */}
          <div style={{
            position: 'absolute',
            top: '15px',
            left: '8px',
            width: '8px',
            height: '8px',
            backgroundColor: 'black',
            borderRadius: '50%',
          }}></div>
          <div style={{
            position: 'absolute',
            top: '15px',
            right: '8px',
            width: '8px',
            height: '8px',
            backgroundColor: 'black',
            borderRadius: '50%',
          }}></div>
          <div style={{
            position: 'absolute',
            top: '30px',
            left: '14px',
            width: '16px',
            height: '2px',
            backgroundColor: 'black',
          }}></div>
        </div>
      )}

      {/* Add character name above */}
      <div style={{
        position: 'absolute',
        top: '-25px',
        width: '120px',
        textAlign: 'center',
        color: 'white',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        padding: '2px 4px',
        borderRadius: '4px',
        fontSize: '12px',
        fontWeight: 'bold',
        left: '50%',
        transform: 'translateX(-50%)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>
        {character.name}
      </div>

      {/* Interaction indicator */}
      {isPlayerClose && (
        <div 
          className="interaction-indicator"
          style={{
            position: 'absolute',
            top: '-45px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '16px',
            height: '16px',
            backgroundColor: 'white',
            borderRadius: '50%',
            border: '2px solid black',
            animation: 'pulse 1s infinite alternate',
          }}
        />
      )}
    </div>
  );
};

export default NPC; 