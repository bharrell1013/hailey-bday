import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useGame } from '../contexts/GameContext';
import characterSpriteSheet from '../assets/sprites/character-sprite.png'; // Import the sprite sheet

export type PlayerPosition = { x: number; y: number };
// Direction type will be imported or used from GameContext if GameContext defines it globally
// For now, ensure GameContext exports it if this component relies on that export.
// type Direction = 'down' | 'up' | 'left' | 'right'; 

interface AvatarProps {
  // Additional props can be added here as needed
}

// Constants for sprite sheet layout and display
const SPRITE_WIDTH = 16; // Width of a single frame in pixels
const SPRITE_HEIGHT = 25; // Height of a single frame in pixels
const TOTAL_FRAMES = 4; // Frames per direction
const ANIMATION_SPEED = 150; // ms per frame
const SCALE = 2; // Adjusted scale for better size consistency
// Removed SPRITE_START_X as it is 0 based on user measurement
// const SPRITE_SHEET_URL = '/character-sprite.png'; // Path from public folder -- REMOVED

// Sprite sheet layout based on user description:
// Down starts at y=38, Right at y=70, Up at y=102, Left at y=134
// Each with 4 frames (0-3), starting at x=0, using updated SPRITE_WIDTH
const walkingAnimations = {
  down: Array.from({ length: TOTAL_FRAMES }, (_, i) => ({ x: i * SPRITE_WIDTH, y: 38 })),  // Start Y: 38
  right: Array.from({ length: TOTAL_FRAMES }, (_, i) => ({ x: i * SPRITE_WIDTH, y: 70 })), // Start Y: 70 (38+25+7)
  up: Array.from({ length: TOTAL_FRAMES }, (_, i) => ({ x: i * SPRITE_WIDTH, y: 102 })), // Start Y: 102 (70+25+7)
  left: Array.from({ length: TOTAL_FRAMES }, (_, i) => ({ x: i * SPRITE_WIDTH, y: 134 })), // Start Y: 134 (102+25+7)
};

const Avatar: React.FC<AvatarProps> = () => {
  const { playerPosition, direction, isMoving } = useGame();

  // console.log(`[Avatar Render] Context values - Direction: ${direction}, IsMoving: ${isMoving}`);

  const [animationFrame, setAnimationFrame] = useState(0);
  const animationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // --- Effect for Animation Interval based on isMoving state (from context) ---
  useEffect(() => {
    if (isMoving) {
      // console.log('[AnimEffect] Starting animation because isMoving is TRUE'); // Keep logs for now if needed
      // Ensure frame resets when direction changes while already moving
      setAnimationFrame(0);
      animationIntervalRef.current = setInterval(() => {
        setAnimationFrame((prevFrame) => (prevFrame + 1) % TOTAL_FRAMES);
      }, ANIMATION_SPEED);
    } else {
      // console.log('[AnimEffect] Clearing animation because isMoving is FALSE');
      if (animationIntervalRef.current) {
        clearInterval(animationIntervalRef.current);
        animationIntervalRef.current = null;
      }
      setAnimationFrame(0); // Reset to the first frame when stopped
    }

    // Cleanup interval on component unmount or if isMoving changes before interval clears
    return () => {
      if (animationIntervalRef.current) {
        // console.log('[AnimEffect Cleanup] Clearing interval');
        clearInterval(animationIntervalRef.current);
        animationIntervalRef.current = null;
      }
    };
  // Depend only on isMoving (and direction to reset frame on direction change)
  }, [isMoving, direction]);

  // --- Calculate Background Position ---
  const getBackgroundPosition = useCallback((): string => {
    // Determine the correct frame array from walkingAnimations based on direction
    const currentDirectionAnimation = walkingAnimations[direction];

    // Get the coordinates for the current frame
    // If not moving, show frame 0. If moving, use animationFrame.
    // Ensure animationFrame is within bounds in case TOTAL_FRAMES changes etc.
    const frameIndex = isMoving ? (animationFrame % TOTAL_FRAMES) : 0;
    const frameCoords = currentDirectionAnimation[frameIndex];

    if (!frameCoords) {
      // console.error(`Missing frameCoords for direction: ${direction}, frameIndex: ${frameIndex}`);
      return '0px 0px'; // Fallback
    }

    // console.log(`[RENDER] Dir: ${direction}, Moving: ${isMoving}, FrameIdx: ${frameIndex}, Coords: (${frameCoords.x}, ${frameCoords.y})`);
    return `-${frameCoords.x}px -${frameCoords.y}px`;
  // Depend on context values and internal animation frame
  }, [direction, isMoving, animationFrame]);

  // Style for the avatar container using the sprite
  const avatarStyle: React.CSSProperties = useMemo(() => ({
    position: 'absolute',
    left: `${playerPosition.x}px`,
    top: `${playerPosition.y}px`,
    width: `${SPRITE_WIDTH}px`,
    height: `${SPRITE_HEIGHT}px`,
    backgroundImage: `url(${characterSpriteSheet})`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: getBackgroundPosition(), // Use memoized function
    transform: `scale(${SCALE})`,
    transformOrigin: 'top left',
    zIndex: 10,
    imageRendering: 'pixelated', // Added for sharper pixels
  }), [playerPosition, getBackgroundPosition]);

  // Render the single div representing the sprite
  return (
    <div className="avatar" style={avatarStyle}>
      {/* Content removed - now rendered via background image */}
    </div>
  );
};

export default Avatar; 