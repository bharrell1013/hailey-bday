import React, { useState, useEffect } from 'react';
import { useDialogue } from '../contexts/DialogueContext';
import { characters } from '../data/gameData';

const DialogueBox: React.FC = () => {
  const { dialogue, advanceDialogue } = useDialogue();
  const [portraitLoaded, setPortraitLoaded] = useState(false);
  const [portraitSrc, setPortraitSrc] = useState<string | null>(null);
  
  // Find the character with the matching name
  const character = dialogue.isVisible 
    ? Object.values(characters).find(char => char.name === dialogue.speaker)
    : null;
  
  // Try to load the portrait image
  useEffect(() => {
    if (!dialogue.isVisible || !character) {
      setPortraitLoaded(false);
      setPortraitSrc(null);
      return;
    }
    
    // Check if the portrait file exists
    try {
      // This might throw an error if the file doesn't exist
      const portraitPath = require(`../assets/sprites/${character.portraitFile}`);
      setPortraitSrc(portraitPath);
      
      const img = new Image();
      img.src = portraitPath;
      
      img.onload = () => {
        setPortraitLoaded(true);
      };
      
      img.onerror = () => {
        setPortraitLoaded(false);
      };
      
      return () => {
        img.onload = null;
        img.onerror = null;
      };
    } catch (error) {
      setPortraitLoaded(false);
      setPortraitSrc(null);
    }
  }, [dialogue.isVisible, character]);
  
  if (!dialogue.isVisible) {
    return null;
  }
  
  // Style for the dialogue box (Stardew Valley style)
  const dialogueBoxStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: '80%',
    maxWidth: '700px',
    backgroundColor: '#f0d098',
    borderRadius: '8px',
    border: '4px solid #8b5a2b',
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.3)',
    padding: '20px',
    display: 'flex',
    zIndex: 1000,
  };
  
  // Style for portrait area
  const portraitContainerStyle: React.CSSProperties = {
    width: '100px',
    height: '100px',
    marginRight: '20px',
    border: '2px solid #8b5a2b',
    backgroundColor: '#d7b789',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    overflow: 'hidden',
    position: 'relative',
  };
  
  // Style for fallback portrait (shown when image is not available)
  const getCharacterColor = () => {
    if (!character) return '#ff5733';
    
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
  
  // Style for the text area
  const textContainerStyle: React.CSSProperties = {
    flexGrow: 1,
    fontFamily: 'Arial, sans-serif',
    fontSize: '18px',
    color: '#432',
    display: 'flex',
    flexDirection: 'column',
  };
  
  // Style for the speaker name
  const speakerNameStyle: React.CSSProperties = {
    fontWeight: 'bold',
    fontSize: '22px',
    marginBottom: '10px',
    color: '#8b5a2b',
  };
  
  // Style for the current text line
  const textLineStyle: React.CSSProperties = {
    lineHeight: '1.5',
    marginBottom: '10px',
  };
  
  // Style for "Click to continue" prompt
  const continuePromptStyle: React.CSSProperties = {
    alignSelf: 'flex-end',
    color: '#8b5a2b',
    fontSize: '16px',
    marginTop: 'auto',
  };
  
  // Handle click on dialogue box
  const handleClick = () => {
    advanceDialogue();
  };

  // Fallback placeholder portrait
  const PlaceholderPortrait = () => (
    <div style={{
      width: '80px',
      height: '80px',
      backgroundColor: getCharacterColor(),
      borderRadius: '50%',
      position: 'relative',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      fontSize: '24px',
      fontWeight: 'bold',
      color: 'white',
    }}>
      {character?.name.charAt(0) || '?'}
    </div>
  );
  
  return (
    <div style={dialogueBoxStyle} onClick={handleClick}>
      <div style={portraitContainerStyle}>
        {/* Show real portrait if loaded, otherwise show placeholder */}
        {portraitLoaded && portraitSrc ? (
          <img 
            src={portraitSrc}
            alt={dialogue.speaker}
            style={{
              width: '100%',
              height: '150%',
              objectFit: 'cover',
              objectPosition: 'center top',
              position: 'absolute',
              top: '0',
            }}
          />
        ) : (
          <PlaceholderPortrait />
        )}
      </div>
      
      <div style={textContainerStyle}>
        <div style={speakerNameStyle}>{dialogue.speaker}</div>
        <div style={textLineStyle}>
          {dialogue.textLines[dialogue.currentLine]}
        </div>
        <div style={continuePromptStyle}>
          {dialogue.currentLine < dialogue.textLines.length - 1 
            ? "▼ Click to continue" 
            : "▼ Click to close"}
        </div>
      </div>
    </div>
  );
};

export default DialogueBox; 