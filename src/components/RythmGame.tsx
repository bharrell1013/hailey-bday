import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as Tone from 'tone';
import { Midi } from '@tonejs/midi';
import './RythmGame.css';

// Import assets from src folder
import fortnightAudio from '../assets/audio/fortnight.mp3';
import fortnightMidi from '../assets/audio/fortnight.mid';
import birdsAudio from '../assets/audio/birds.mp3';
import birdsMidi from '../assets/audio/birds.mid';

interface RythmGameProps {
  boothId: string; // To potentially fetch/store high scores
  onClose: () => void; // Function to close the modal
}

// --- Game Configuration ---
const LANE_KEYS = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight']; // Or use 'a', 's', 'k', 'l' etc.
const NUM_LANES = LANE_KEYS.length;
// Removed NOTE_SPEED constant as it's calculated dynamically
const HIT_WINDOW_PERFECT = 100; // Milliseconds for perfect hit
const HIT_WINDOW_GOOD = 225; // Milliseconds for good hit
const NOTE_PREVIEW_TIME = 2; // Seconds before note reaches target line

interface Note {
  id: string; // Unique identifier (e.g., from MIDI note)
  time: number; // Time in seconds when the note should be hit (from MIDI)
  lane: number; // Index of the lane (0 to NUM_LANES - 1)
  duration: number; // Duration of the note (for hold notes, if implemented)
  position: number; // Current vertical position (managed by game loop)
  hasBeenHit: boolean;
  hitResult: 'Perfect' | 'Good' | 'Miss' | null;
}

interface Song {
    id: string;
    title: string;
    artist: string;
    audioUrl: string; // Path to mp3/ogg file
    midiUrl: string; // Path to midi file
}

// --- Song Data (Using imported assets) ---
const songs: Song[] = [
    { id: 'fortnight', title: 'Fortnight', artist: 'Hailey', audioUrl: fortnightAudio, midiUrl: fortnightMidi },
    { id: 'birds', title: 'Birds of a Feather', artist: 'Billie Eilish', audioUrl: birdsAudio, midiUrl: birdsMidi },
];

const RythmGame: React.FC<RythmGameProps> = ({ boothId, onClose }) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNotes, setActiveNotes] = useState<Note[]>([]); // Notes currently visible on screen
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [gameState, setGameState] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'finished'>('idle');
  const [gameTime, setGameTime] = useState<number>(0); // Time elapsed in the current game attempt
  const [hitFeedback, setHitFeedback] = useState<{ [key: number]: string | null }>({}); // Feedback per lane
  const [highScore, setHighScore] = useState<number | null>(null); // High score state
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);

  const gameContainerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Tone.Player | null>(null);
  const midiDataRef = useRef<Midi | null>(null);
  const gameLoopRef = useRef<number | null>(null);
  const gameEndTimeoutRef = useRef<number | null>(null); // Ref for game end schedule timeout

  // --- Audio and MIDI Loading ---
  const loadSong = useCallback(async (song: Song) => {
    setGameState('loading');
    setNotes([]);
    setActiveNotes([]);
    setScore(0);
    setCombo(0);
    setMultiplier(1);
    setGameTime(0);
    setIsNewHighScore(false);
    if (gameEndTimeoutRef.current) {
        Tone.Transport.clear(gameEndTimeoutRef.current); // Clear previous game end schedule
        gameEndTimeoutRef.current = null;
    }

    // Load high score for the selected song
    const savedScore = localStorage.getItem(`rythmGameHighScore_${boothId}_${song.id}`);
    setHighScore(savedScore ? parseInt(savedScore, 10) : null);
    console.log(`Loaded high score for ${song.id}: ${savedScore}`);

    try {
        await Tone.start(); // Required for user gesture
        console.log("AudioContext attempted start. State:", Tone.context.state);

        // Dispose previous player if exists
        if (playerRef.current) {
            playerRef.current.dispose();
        }
        Tone.Transport.cancel(); // Clear ALL previous Transport schedules
        Tone.Transport.position = 0; // Reset transport position

        // 1. Create the player
        console.log("Creating Tone.Player...");
        const player = new Tone.Player().toDestination();
        playerRef.current = player;

        // 2. Explicitly load and wait for the audio file for *this* player
        console.log(`Attempting to load audio: ${song.audioUrl}`);
        await player.load(song.audioUrl);
        console.log(`Audio loaded successfully for player: ${song.title}, Duration: ${player.buffer.duration}`);

        // 3. *After* audio is loaded, load the MIDI
        console.log(`Attempting to load MIDI: ${song.midiUrl}`);
        const midi = await Midi.fromUrl(song.midiUrl);
        midiDataRef.current = midi;
        console.log(`MIDI loaded successfully: ${song.title}`);

        // 4. Process MIDI and schedule notes (now that both are loaded)
        const scheduledNotes: Note[] = [];
        let processedTrack = false;
        console.log(`MIDI has ${midi.tracks.length} tracks.`);

        // Iterate through tracks to find the first one with notes
        for (let i = 0; i < midi.tracks.length; i++) {
            const track = midi.tracks[i];
            if (track.notes.length > 0 && !processedTrack) {
                console.log(`Processing notes from track ${i} (${track.name || 'No Name'}). Instrument: ${track.instrument.name}. Note Count: ${track.notes.length}`);
                track.notes.forEach((note) => {
                    // No sampling for now, add all notes from this track
                    const lane = note.midi % NUM_LANES;
                    scheduledNotes.push({
                        id: `${note.ticks}-${note.midi}-${note.time}`, // More unique ID
                        time: note.time,
                        lane: lane,
                        duration: note.duration,
                        position: -1, // Start off-screen (will be calculated in gameLoop)
                        hasBeenHit: false,
                        hitResult: null,
                    });
                });
                processedTrack = true; // Stop after processing the first track with notes
                // break; // Uncomment this line if you strictly want only the *very first* track with notes
            }
        }

        if (!processedTrack) {
            console.warn(`No tracks with notes found in the MIDI file.`);
            // Handle the case where the MIDI might be empty or structured differently
        }

        scheduledNotes.sort((a, b) => a.time - b.time);
        setNotes(scheduledNotes);
        console.log(`Scheduled ${scheduledNotes.length} notes`);

        // Schedule game end event
        if (playerRef.current && playerRef.current.loaded) {
            const duration = playerRef.current.buffer.duration;
            const eventId = Tone.Transport.scheduleOnce((time) => {
                setGameState(currentGameState => {
                    if (currentGameState === 'playing') {
                        console.log("Song ended via schedule, finishing game at time:", time);
                        return 'finished';
                    }
                    return currentGameState;
                });
            }, duration + 0.5);
            gameEndTimeoutRef.current = eventId;
            console.log(`Game end scheduled at ${duration + 0.5} seconds with ID: ${eventId}`);
        }

        // 5. Finally, set the song and update game state
        setCurrentSong(song);
        setGameState('idle'); // Ready to play

    } catch (error) {
        console.error("Error loading song:", error);
        alert(`Failed to load song: ${error instanceof Error ? error.message : String(error)}`);
        setGameState('idle'); // Reset state on error
        setCurrentSong(null); // Clear current song on error
    }
  }, [boothId]); // Removed gameState dependency


  // --- Game Loop (requestAnimationFrame) ---
  const gameLoop = useCallback((timestamp: number) => {
    // Ensure game is playing and refs are available
    if (gameState !== 'playing' || !playerRef.current || !gameContainerRef.current) {
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
    }

    // Get current time from Tone.Transport for synchronization
    const elapsed = Tone.Transport.seconds;
    setGameTime(elapsed);

    const containerHeight = gameContainerRef.current.offsetHeight;
    const targetLineY = containerHeight; // Notes hit the bottom line
    const calculatedSpeed = containerHeight / NOTE_PREVIEW_TIME; // Pixels per second

    setActiveNotes(prevActiveNotes => {
        // Work with a mutable copy, explicitly typed
        let currentActiveNotes: Note[] = [...prevActiveNotes];

        // --- Add New Notes --- 
        // Efficiently find notes that should *now* be within the preview window
        notes.forEach(note => {
            // Conditions to add a note:
            // 1. Not already hit
            // 2. Not already in activeNotes
            // 3. Its target time is within the preview window starting from now
            if (!note.hasBeenHit && 
                !currentActiveNotes.some(an => an.id === note.id) &&
                note.time >= elapsed && 
                note.time < elapsed + NOTE_PREVIEW_TIME)
            {
                // Calculate initial position based on how far into the preview window it should be
                const timeUntilHit = note.time - elapsed;
                const initialPosition = targetLineY - (timeUntilHit * calculatedSpeed);
                // Only add if it makes sense (e.g., not already past the target)
                if (initialPosition > -50) { // Allow starting slightly above the view
                     currentActiveNotes.push({ ...note, position: initialPosition });
                }
            }
        });

        // --- Update Positions & Check for Misses --- 
        currentActiveNotes = currentActiveNotes
            .map((note): Note => {
                if (note.hasBeenHit) return note; // Don't process notes already hit/missed

                // Calculate the new position based on elapsed time
                // Position represents distance from the top (0)
                const timeSinceNoteShouldHaveAppeared = elapsed - (note.time - NOTE_PREVIEW_TIME);
                const currentPosition = timeSinceNoteShouldHaveAppeared * calculatedSpeed;

                // Check for miss: If the current time is past the note's target time + the allowed window
                const timeDiff = (elapsed - note.time) * 1000; // Difference in ms from target hit time
                if (timeDiff > HIT_WINDOW_GOOD) { // Note is past the hit window
                    console.log(`Missed note ${note.id} at time ${elapsed.toFixed(2)} (target: ${note.time.toFixed(2)})`);
                    setCombo(0); // Reset combo on miss
                    setMultiplier(1); // Reset multiplier
                    // Return note marked as missed
                    return { ...note, hasBeenHit: true, hitResult: 'Miss', position: currentPosition };
                }

                // Otherwise, update the position
                return { ...note, position: currentPosition };
            })
            // Remove notes that are far below the hit line (already missed or successfully hit and moved off)
            // Also filters out any potential undefined/null from map if logic were different
            .filter((note): note is Note => note.position < targetLineY + 150);

        return currentActiveNotes;
    });

    // Continue the loop
    gameLoopRef.current = requestAnimationFrame(gameLoop);
    // Dependencies: gameState ensures loop stops/starts correctly.
    // notes provides the source data. NOTE_PREVIEW_TIME affects calculations.
    // HIT_WINDOW_GOOD is used for miss detection.
  }, [gameState, notes, NOTE_PREVIEW_TIME, HIT_WINDOW_GOOD]);

  // --- Input Handling ---
  const handleKeyPress = useCallback((event: KeyboardEvent) => {
    if (gameState !== 'playing') return; // Only handle input while playing

    const keyIndex = LANE_KEYS.indexOf(event.key);
    if (keyIndex === -1) return; // Key not used for this game

    const pressTime = Tone.Transport.seconds; // Use synchronized time

    let hitDetected = false;
    let closestNote: Note | null = null;
    let minTimeDiff = Infinity;

    // Find the *closest*, *unhit* note in the *correct lane* that is within the *hit window*
    activeNotes.forEach(note => {
        if (note.lane === keyIndex && !note.hasBeenHit) {
            const timeDiff = Math.abs(note.time - pressTime) * 1000; // Difference in milliseconds
            // Check if it's within the hittable window (GOOD is the max)
            if (timeDiff <= HIT_WINDOW_GOOD) {
                // Check if it's closer than the previous closest note found
                if (timeDiff < minTimeDiff) {
                    minTimeDiff = timeDiff;
                    closestNote = note;
                }
            }
        }
    });

    // Process the hit if a suitable note was found
    if (closestNote) {
        // Assert type here to satisfy TypeScript, as we checked closestNote is not null
        const noteToHit = closestNote as Note;
        const timeDifference = Math.abs(noteToHit.time - pressTime) * 1000;

        let result: 'Perfect' | 'Good' = 'Good';
        let scoreIncrease = 100; // Base score for Good

        if (timeDifference <= HIT_WINDOW_PERFECT) {
            result = 'Perfect';
            scoreIncrease = 200; // Base score for Perfect
            console.log(`Perfect Hit! Note ${noteToHit.id} (Diff: ${timeDifference.toFixed(1)}ms)`);
        } else {
            console.log(`Good Hit. Note ${noteToHit.id} (Diff: ${timeDifference.toFixed(1)}ms)`);
        }

        setScore(prev => prev + scoreIncrease * multiplier);
        const newCombo = combo + 1;
        setCombo(newCombo);

        // Increase multiplier every 10 combo points (adjust logic as needed)
        if (newCombo > 0 && newCombo % 10 === 0) {
             setMultiplier(prev => prev + 1);
        }

        // Mark note as hit and provide visual feedback
        setActiveNotes(prev => prev.map(n => n.id === noteToHit.id ? { ...n, hasBeenHit: true, hitResult: result } : n));
        setHitFeedback(prev => ({ ...prev, [keyIndex]: result }));
        setTimeout(() => setHitFeedback(prev => ({ ...prev, [keyIndex]: null })), 200); // Clear feedback shortly after
        hitDetected = true;

    }

    // Handle feedback for key press that doesn't hit a note
    if (!hitDetected) {
      // Optional: Penalty for pressing key with no note nearby (e.g., break combo)
       console.log(`Key press ${event.key} - No note hit`);
        // setCombo(0); // Reset combo on wrong key press? (Can be harsh)
        // setMultiplier(1);
        setHitFeedback(prev => ({ ...prev, [keyIndex]: 'Miss' })); // Show miss feedback briefly
        setTimeout(() => setHitFeedback(prev => ({ ...prev, [keyIndex]: null })), 200);
    }

    // Dependencies: gameState ensures it only runs while playing.
    // activeNotes is the list to check against.
    // combo and multiplier are needed for scoring.
    // HIT_WINDOW constants define the timing.
  }, [gameState, activeNotes, combo, multiplier, HIT_WINDOW_PERFECT, HIT_WINDOW_GOOD]);

  // --- Add/Remove Keyboard Listener Effect ---
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
    // handleKeyPress dependency is crucial
  }, [handleKeyPress]);

  // --- Game Action Functions ---

  // Function to process score and high score logic (moved up)
  const processEndOfGame = useCallback(() => {
      if (playerRef.current && currentSong) { // Ensure song context exists
          const currentFinalScore = score;
          console.log(`Processing end of game. Final score: ${currentFinalScore}, Current High Score: ${highScore}`);
          if (highScore === null || currentFinalScore > highScore) {
              if (!isNewHighScore) { // Check flag to avoid redundant updates if already set
                  console.log(`New high score detected: ${currentFinalScore}`);
                  setIsNewHighScore(true);
                  setHighScore(currentFinalScore);
                  localStorage.setItem(`rythmGameHighScore_${boothId}_${currentSong.id}`, currentFinalScore.toString());
                  console.log(`Saved new high score for ${currentSong.title}: ${currentFinalScore}`);
              }
          } else {
              setIsNewHighScore(false); // Ensure flag is false if not a new high score
          }
     }
  }, [score, highScore, isNewHighScore, boothId, currentSong]); // Dependencies for processing score

  // --- Start/Stop Game Loop Effect (Now after processEndOfGame) ---
  useEffect(() => {
    console.log(`[GameState Effect] Running for gameState: ${gameState}, Transport state: ${Tone.Transport.state}`);
    if (gameState === 'playing') {
        const wasPaused = Tone.Transport.state === 'paused'; // Check *before* any operations
        const pausedTime = Tone.Transport.seconds; // Get paused time if applicable

        if (wasPaused) {
            console.log("[GameState Effect] Resuming transport from paused state at time:", pausedTime);
            // Ensure player is explicitly started from the paused time if it was also paused/stopped
            // Tone.Transport.start will resume from its current position if no time is given,
            // but if a time is given, it seeks to that time.
            Tone.Transport.start(Tone.now(), pausedTime); // Resume transport from where it was
            playerRef.current?.start(Tone.now(), pausedTime); // Sync player start to this resume point
            console.log("Transport state after resume call:", Tone.Transport.state);
        } else { // Handles fresh start (from idle/finished or if transport was unexpectedly stopped)
            if (Tone.Transport.state !== 'stopped') {
                console.log("Transport not stopped before fresh play, stopping now...");
                Tone.Transport.stop();
                playerRef.current?.stop(); // Also stop player if transport was running
                Tone.Transport.position = 0;
            }
            const audioContextStartTime = Tone.now();
            console.log("Scheduling Transport/Player for fresh start at:", audioContextStartTime);
            Tone.Transport.start(audioContextStartTime);
            playerRef.current?.start(audioContextStartTime);
            console.log("Transport state after fresh start call:", Tone.Transport.state);
        }

        // Start the rendering loop
        if (!gameLoopRef.current) { // Avoid duplicate loops
           gameLoopRef.current = requestAnimationFrame(gameLoop);
        }
    } else if (gameState === 'paused') {
        console.log('[GameState Effect] Pausing transport...');
        if (Tone.Transport.state === 'started') {
            Tone.Transport.pause();
            playerRef.current?.stop(); // Explicitly stop the player when pausing
            console.log("[GameState Effect] Transport paused and Player stopped. State:", Tone.Transport.state);
        }
    } else if (gameState === 'finished' || gameState === 'idle') {
        // Stop transport if it's running or paused
        console.log(`[GameState Effect] Stopping transport (state: ${gameState})...`);
        if (Tone.Transport.state !== 'stopped') {
            Tone.Transport.stop();
            playerRef.current?.stop(); // Explicitly stop the player
            console.log(`Transport and Player stopped due to state: ${gameState}. Transport State:`, Tone.Transport.state);
            Tone.Transport.position = 0; // Explicitly reset position
        }
         // Stop the rendering loop if it's running
        if (gameLoopRef.current) {
            cancelAnimationFrame(gameLoopRef.current);
            gameLoopRef.current = null;
        }
        // Process scores only when finishing
        if (gameState === 'finished') {
            processEndOfGame();
        }
         // Reset visual game time display only when idle
        if (gameState === 'idle') {
             setGameTime(0);
        }
    }

    // Cleanup function for when the component unmounts or gameState changes *before* next effect run
    return () => {
       console.log(`[GameState Effect Cleanup] Running for gameState: ${gameState}, Transport state: ${Tone.Transport.state}`);
       // Stop the rendering loop if it's running
       if (gameLoopRef.current) {
            cancelAnimationFrame(gameLoopRef.current);
            gameLoopRef.current = null;
            console.log("Cancelled game loop in cleanup.");
       }
       // We generally don't need to stop transport in cleanup if state transitions handle it,
       // UNLESS the component unmounts completely mid-game.
       // Tone.Transport is global, stopping it here might affect other things if not careful.
       // The stop logic within the effect for 'finished'/'idle' is usually sufficient.

       // Clear any pending game end timeout *during* cleanup
       if (gameEndTimeoutRef.current) {
           Tone.Transport.clear(gameEndTimeoutRef.current);
           gameEndTimeoutRef.current = null;
           console.log("Cleared game end schedule in cleanup.");
       }
    };
  }, [gameState, gameLoop]); // MODIFIED Dependency: Removed processEndOfGame

  const startGame = () => {
      // Can only start from idle or finished state with a song loaded
      if (currentSong && (gameState === 'idle' || gameState === 'finished')) {
           console.log(`[startGame] Current state: ${gameState}, Transport state: ${Tone.Transport.state}. Resetting and setting state to playing...`);
           // Reset game state for a new playthrough
            setScore(0);
            setCombo(0);
            setMultiplier(1);
            setGameTime(0);
            setActiveNotes([]); // Clear visual notes from previous run
            setIsNewHighScore(false);
            // Important: Reset hit status on the master list of notes
            setNotes(prevNotes => prevNotes.map(n => ({ ...n, hasBeenHit: false, hitResult: null })));
            // Clear any previous hit feedback indicators
            setHitFeedback({});
            // Set state to playing (triggers the useEffect to start Tone.Transport and the game loop)
            setGameState('playing');
            console.log("[startGame] Set state to playing. Transport should start via useEffect.");
      }
  };

  const pauseGame = () => {
      if (gameState === 'playing') {
          console.log(`[pauseGame] Current state: ${gameState}, Transport state: ${Tone.Transport.state}. Setting state to paused...`);
          setGameState('paused'); // Triggers useEffect to pause Tone.Transport
          console.log('[pauseGame] Set state to paused. Transport should pause via useEffect.');
      }
  };

    const resumeGame = () => {
        if (gameState === 'paused') {
            console.log(`[resumeGame] Current state: ${gameState}, Transport state: ${Tone.Transport.state}. Setting state to playing...`);
            // playerRef.current?.start(Tone.now(), Tone.Transport.seconds); // REMOVED - Handled by useEffect
            // Tone.Transport.start(Tone.now(), Tone.Transport.seconds); // REMOVED - Handled by useEffect
            setGameState('playing'); // Triggers useEffect to resume game loop and transport
            console.log('[resumeGame] Set state to playing. Transport should resume via useEffect.');
        }
    };

   const stopGame = () => {
        // Manually stopping the game
        if (gameState === 'playing' || gameState === 'paused') {
            console.log(`[stopGame] Current state: ${gameState}, Transport state: ${Tone.Transport.state}. Setting state to finished...`);
            // Clear any scheduled end event
             if (gameEndTimeoutRef.current) {
                Tone.Transport.clear(gameEndTimeoutRef.current);
                gameEndTimeoutRef.current = null;
                console.log("Cleared game end schedule due to manual stop.");
            }
            setGameState('finished'); // Triggers useEffect to stop transport and process score
            processEndOfGame(); // Process score immediately on manual stop
            console.log('[stopGame] Set state to finished. Transport should stop via useEffect.');
        }
   };

  // --- Render Logic ---
  return (
    <div className="rythm-game-overlay">
      <div className="rythm-game-container" ref={gameContainerRef}>
        <button className="rythm-game-close-button" onClick={onClose} disabled={gameState === 'playing'}>×</button>
        <h2>Rhythm Challenge{currentSong ? `: ${currentSong.title}` : ''}</h2>

        {/* --- Song Selection --- */} 
        {gameState === 'idle' && !currentSong && (
            <div className="song-selection">
                <h3>Select a Song</h3>
                {songs.length > 0 ? (
                    songs.map(song => (
                        <button key={song.id} onClick={() => loadSong(song)}>
                            Play "{song.title}" by {song.artist}
                        </button>
                    ))
                ) : (
                    <p>No songs available. Add audio/MIDI files to public/assets and update the component.</p>
                )}
            </div>
        )}

         {/* --- Loading Indicator --- */} 
         {gameState === 'loading' && <p>Loading song...</p>}

        {/* --- Gameplay Area --- */} 
        {(gameState === 'playing' || gameState === 'paused' || gameState === 'finished') && gameContainerRef.current && currentSong && (
          <>
            {/* Game Stats */} 
            <div className="game-stats">
              <span>Score: {score}</span>
              <span>Combo: {combo}</span>
              <span>Multiplier: x{multiplier}</span>
              <span>Time: {gameTime.toFixed(2)}s</span>
              {/* Display high score if available */} 
              {highScore !== null && <span>High Score: {highScore}</span>}
            </div>
            {/* Game Area with Lanes and Notes */} 
            <div className="game-area">
                {LANE_KEYS.map((key, index) => (
                    <div key={index} className="note-lane">
                        {/* Render notes currently active in this lane */}
                        {activeNotes.filter(note => note.lane === index).map(note => {
                            let arrowClass = '';
                            if (note.lane === 0) arrowClass = 'note-arrow-left';
                            else if (note.lane === 1) arrowClass = 'note-arrow-down';
                            else if (note.lane === 2) arrowClass = 'note-arrow-up';
                            else if (note.lane === 3) arrowClass = 'note-arrow-right';

                            return (
                                <div
                                    key={note.id}
                                    className={`note ${note.hitResult?.toLowerCase() ?? ''}`}
                                    style={{
                                        top: `${note.position}px`,
                                    }}
                                >
                                    <div className={`note-arrow-shape ${arrowClass}`}></div>
                                </div>
                            );
                        })}
                        {/* Hit Zone at the bottom of the lane */}
                         <div className="hit-zone">
                            <div className={`key-indicator ${hitFeedback[index] ? 'hit-feedback-' + hitFeedback[index]?.toLowerCase() : ''}`}>{key.replace('Arrow', '')}</div>
                            {/* Display hit result text (Perfect/Good/Miss) */} 
                            {hitFeedback[index] && <span className={`hit-result-text ${hitFeedback[index]?.toLowerCase()}`}>{hitFeedback[index]}</span>}
                        </div>
                    </div>
                ))}
            </div>
            {/* Game Controls */} 
             <div className="game-controls">
                {gameState === 'playing' && <button onClick={pauseGame}>Pause</button>}
                {gameState === 'paused' && <button onClick={resumeGame}>Resume</button>}
                {(gameState === 'playing' || gameState === 'paused') && <button onClick={stopGame}>Stop Game</button>}
             </div>
          </>
        )}

         {/* --- Start Button (when song loaded and idle/finished) --- */} 
         {gameState === 'idle' && currentSong && (
             <div className="game-controls">
                <button onClick={startGame}>Start "{currentSong.title}"</button>
                <button onClick={() => { setCurrentSong(null); setGameState('idle'); }}>Change Song</button>
             </div>
         )}

         {/* --- Finished State Display --- */} 
         {gameState === 'finished' && currentSong && (
             <div className="game-results">
                 <h3>Game Over!</h3>
                 <p>Song: {currentSong.title}</p>
                 <p>Final Score: {score}</p>
                 {/* Display high score messages */} 
                 {isNewHighScore && <p className="new-high-score">✨ New High Score! ✨</p>}
                 {highScore !== null && !isNewHighScore && <p>High Score: {highScore}</p>}
                 {/* Controls after finishing */} 
                 <div className="game-controls">
                    <button onClick={startGame}>Play Again</button>
                    <button onClick={() => { setCurrentSong(null); setGameState('idle'); }}>Choose Another Song</button>
                 </div>
             </div>
         )}

      </div>
    </div>
  );
};

export default RythmGame; 