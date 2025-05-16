import React, { useState, useEffect } from 'react';
import { useGame } from '../contexts/GameContext';
import { useDialogue } from '../contexts/DialogueContext';
import { characters, booths as gameBooths } from '../data/gameData';

type NPCProps = {
  characterId: string;
  position: { x: number; y: number };
  onInteract?: () => void;
  styleProps?: React.CSSProperties;
  boothId?: string;
};

// Distance at which player can interact with NPC
const INTERACTION_DISTANCE = 80;

const NPC: React.FC<NPCProps> = ({ characterId, position, onInteract, styleProps, boothId: propBoothId }) => {
  const { playerPosition, boothStates, updateBoothState, finalSceneActive, setGameCompleted } = useGame();
  const { showDialogue } = useDialogue();
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const ME_NPC_ID_INTERNAL = 'me_npc'; // Define for local comparison

  // Determine the boothId for this NPC if not directly passed
  // This is a fallback in case it's not passed, but ideally Fairground should pass it.
  const npcBoothId = propBoothId || Object.values(gameBooths).find(b => b.characterId === characterId)?.id;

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
      let dialogueLinesToShow: string[] | undefined = undefined;
      let dialogueType = 'greeting';

      // Special handling for ME_NPC_ID in the final scene
      if (finalSceneActive && characterId === ME_NPC_ID_INTERNAL) {
        if (character.dialogues.finalDialogue && character.dialogues.finalDialogue.length > 0) {
          dialogueLinesToShow = character.dialogues.finalDialogue;
          dialogueType = 'finalMeNPC';
          // Call setGameCompleted after this dialogue is shown
          // We'll do this by passing a callback to showDialogue if possible, or setting a flag
          // For now, let's assume showDialogue is synchronous for simplicity here, or we handle it in DialogueContext
        } else {
          // Fallback if finalDialogue is missing for some reason
          dialogueLinesToShow = character.dialogues.greeting;
          dialogueType = 'finalMeNPCGreetingFallback';
        }
      } else if (npcBoothId && character.dialogues.gameWin && character.dialogues.greeting) {
        // Regular booth NPC dialogue logic (win states, etc.)
        const currentBoothState = boothStates[npcBoothId];
        const gameAlreadyWon = currentBoothState?.gamePlayed;
        const dialogueStage = currentBoothState?.characterDialogueStage || 0;

        if (gameAlreadyWon && !finalSceneActive) { // Only show win dialogue if not in final scene (they might say greetings in final scene)
          if (dialogueStage < 1) {
            dialogueLinesToShow = character.dialogues.gameWin;
            dialogueType = 'gameWinFirstTime';
            updateBoothState(npcBoothId, { characterDialogueStage: 1 });
          } else {
            dialogueLinesToShow = character.dialogues.greeting;
            dialogueType = 'greetingAfterWin';
          }
        } else if (finalSceneActive && characterId !== ME_NPC_ID_INTERNAL && character.dialogues.finalSceneGreeting && character.dialogues.finalSceneGreeting.length > 0) {
          // Use finalSceneGreeting for other NPCs in the final scene
          dialogueLinesToShow = character.dialogues.finalSceneGreeting;
          dialogueType = 'finalSceneGreetingParticipant';
        } else if (finalSceneActive && character.dialogues.greeting) { // Fallback for final scene participants if no finalSceneGreeting
            dialogueLinesToShow = character.dialogues.greeting;
            dialogueType = 'greetingFinalSceneParticipantFallback';
        }else {
          dialogueLinesToShow = character.dialogues.greeting;
          dialogueType = 'greetingPreWin';
        }
      } else if (character.dialogues.greeting) {
        // Default greeting for NPCs not associated with booths or if other conditions don't match
        dialogueLinesToShow = character.dialogues.greeting;
        dialogueType = 'defaultGreeting';
      }
      
      if (dialogueLinesToShow && dialogueLinesToShow.length > 0) {
        const randomIndex = Math.floor(Math.random() * dialogueLinesToShow.length);
        showDialogue(character.name, [dialogueLinesToShow[randomIndex]]); 
        console.log(`NPC ${character.name} (Booth: ${npcBoothId || 'N/A'}) clicked. FinalScene: ${finalSceneActive}. Dialogue type: ${dialogueType}, Stage: ${boothStates[npcBoothId || '']?.characterDialogueStage}`);
        
        // If this was ME_NPC's final dialogue, trigger game completed state
        if (dialogueType === 'finalMeNPC') {
          // Optionally add a small delay before setting game completed to allow dialogue to be read
          setTimeout(() => {
            setGameCompleted(true);
            console.log("ME_NPC final dialogue shown, game marked as completed.");
          }, 500); // 0.5 second delay, adjust as needed
        }
      } else {
        // Absolute fallback if no dialogues are defined at all for the character (should not happen with good data)
        showDialogue(character.name, ["..."]); // Show ellipsis if no lines found
        console.log(`NPC ${character.name} clicked. No dialogue lines found. Fallback to ellipsis.`);
      }
      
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