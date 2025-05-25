import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as Tone from 'tone';
import { Midi, type Track } from '@tonejs/midi';
import './RythmGame.css';
import { useGame } from '../contexts/GameContext'; // Corrected import path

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
  const [activeNotes, setActiveNotes] = useState<Note[]>([]);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [gameState, setGameState] = useState<'idle' | 'loading' | 'trackSelection' | 'playing' | 'paused' | 'finished'>('idle');
  const [gameTime, setGameTime] = useState<number>(0);
  const [hitFeedback, setHitFeedback] = useState<{ [key: number]: string | null }>({});
  const [highScore, setHighScore] = useState<number | null>(null);
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);
  const [selectedMidiTrackIndex, setSelectedMidiTrackIndex] = useState<number | null>(null);

  const { updateBoothState, pauseBackgroundMusic, playBackgroundMusic, isBackgroundMusicPlaying: wasBgMusicPlayingInitially } = useGame(); // Get background music controls
  const wasBgMusicPlayingWhenGameStarted = useRef(false); // To track initial state

  const gameContainerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Tone.Player | null>(null);
  const midiDataRef = useRef<Midi | null>(null);
  const gameLoopRef = useRef<number | null>(null);
  const gameEndTimeoutRef = useRef<number | null>(null); // Ref for game end schedule timeout

  // Ref for processEndOfGame to break useEffect dependency cycle
  const processEndOfGameRef = useRef<() => void>(() => {});

  const handleCloseCleanup = useCallback(() => {
    // This function will be called by the close button
    // It ensures music resumes if it was playing
    if (wasBgMusicPlayingWhenGameStarted.current) {
        console.log("Modal closed, attempting to resume background music because it was playing.");
        playBackgroundMusic();
    } else {
        console.log("Modal closed, background music was not playing initially or state unclear, not resuming.");
    }
    // It also explicitly stops Tone.Transport and player if they are running
    // which might happen if the game is closed while paused or even playing.
    if (Tone.Transport.state !== 'stopped') {
        Tone.Transport.stop();
        playerRef.current?.stop();
        Tone.Transport.position = 0;
        console.log("Transport and player stopped due to modal close.");
    }
    if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
        gameLoopRef.current = null;
    }
    if (gameEndTimeoutRef.current) {
        Tone.Transport.clear(gameEndTimeoutRef.current);
        gameEndTimeoutRef.current = null;
    }
    onClose(); // Call the original onClose prop
  }, [onClose, playBackgroundMusic]);

  // --- Audio and MIDI Loading ---
  const loadSong = useCallback(async (song: Song) => {
    setGameState('loading');
    wasBgMusicPlayingWhenGameStarted.current = wasBgMusicPlayingInitially; // Store initial state
    setNotes([]);
    setActiveNotes([]);
    setScore(0);
    setCombo(0);
    setMultiplier(1);
    setGameTime(0);
    setIsNewHighScore(false);
    setSelectedMidiTrackIndex(null);
    setHighScore(null);

    if (gameEndTimeoutRef.current) {
        Tone.Transport.clear(gameEndTimeoutRef.current);
        gameEndTimeoutRef.current = null;
    }

    try {
        await Tone.start();
        console.log("AudioContext attempted start. State:", Tone.context.state);

        if (playerRef.current) {
            playerRef.current.dispose();
        }
        Tone.Transport.cancel();
        Tone.Transport.position = 0;

        console.log("Creating Tone.Player...");
        const player = new Tone.Player().toDestination();
        playerRef.current = player;

        console.log(`Attempting to load audio: ${song.audioUrl}`);
        await player.load(song.audioUrl);
        console.log(`Audio loaded successfully for player: ${song.title}, Duration: ${player.buffer.duration}`);

        console.log(`Attempting to load MIDI: ${song.midiUrl}`);
        const midi = await Midi.fromUrl(song.midiUrl);
        midiDataRef.current = midi;
        console.log(`MIDI loaded successfully: ${song.title}, with ${midi.tracks.length} tracks.`);

        // Schedule game end event based on audio duration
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

        setCurrentSong(song);
        setGameState('trackSelection');

    } catch (error) {
        console.error("Error loading song:", error);
        alert(`Failed to load song: ${error instanceof Error ? error.message : String(error)}`);
        setGameState('idle');
        setCurrentSong(null);
        setSelectedMidiTrackIndex(null);
        midiDataRef.current = null;
        if (wasBgMusicPlayingWhenGameStarted.current) {
            console.log("Error loading song, resuming background music.");
            playBackgroundMusic(); // Resume if loading failed and it was playing
        }
    }
  }, [wasBgMusicPlayingInitially, pauseBackgroundMusic, playBackgroundMusic]);

  const selectTrack = useCallback((trackIndex: number) => {
    if (!currentSong || !midiDataRef.current || !midiDataRef.current.tracks[trackIndex]) {
      console.error("Cannot select track: Missing current song, MIDI data, or track index is invalid.");
      setGameState('idle'); // Go back to a safe state
      setCurrentSong(null); // Clear song to force re-selection
      return;
    }

    const track = midiDataRef.current.tracks[trackIndex];
    if (track.notes.length === 0) {
        console.warn(`Selected track ${trackIndex} has no notes. Please choose another track.`);
        // Optionally, show an alert to the user
        alert(`Track "${track.name || `Track ${trackIndex + 1}`}" has no notes. Please select a different track.`);
        return; // Stay in trackSelection state
    }

    console.log(`Selected track ${trackIndex}: ${track.name || `Track ${trackIndex + 1}`}, Instrument: ${track.instrument.name}, Notes: ${track.notes.length}`);

    const scheduledNotes: Note[] = [];
    track.notes.forEach(note => {
        const lane = note.midi % NUM_LANES;
        scheduledNotes.push({
            id: `${note.ticks}-${note.midi}-${note.time}-${trackIndex}`, // Include trackIndex for more unique ID if tracks can have identical notes
            time: note.time,
            lane: lane,
            duration: note.duration,
            position: -1,
            hasBeenHit: false,
            hitResult: null,
        });
    });
    scheduledNotes.sort((a, b) => a.time - b.time);
    setNotes(scheduledNotes);
    console.log(`Scheduled ${scheduledNotes.length} notes from track ${trackIndex}`);

    setSelectedMidiTrackIndex(trackIndex);

    // Load high score for this specific song and track
    const highScoreKey = `rythmGameHighScore_${boothId}_${currentSong.id}_${trackIndex}`;
    const savedScore = localStorage.getItem(highScoreKey);
    setHighScore(savedScore ? parseInt(savedScore, 10) : null);
    console.log(`Loaded high score for ${currentSong.title} - Track ${trackIndex}: ${savedScore}`);
    setIsNewHighScore(false); // Reset new high score flag

    setGameState('idle'); // Ready to start playing this track

  }, [currentSong, boothId]);

  // --- Game Loop (requestAnimationFrame) ---
  const gameLoop = useCallback((timestamp: number) => {
    if (gameState !== 'playing' || !playerRef.current || !gameContainerRef.current) {
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
    }

    const elapsed = Tone.Transport.seconds;
    setGameTime(elapsed);

    const containerHeight = gameContainerRef.current.offsetHeight;
    const targetLineY = containerHeight;
    const calculatedSpeed = containerHeight / NOTE_PREVIEW_TIME;

    // console.log(`Game Loop - Elapsed: ${elapsed.toFixed(2)}, NumNotes: ${notes.length}, ActiveNotes: ${activeNotes.length}`); // General log

    setActiveNotes(prevActiveNotes => {
        let currentActiveNotes: Note[] = [...prevActiveNotes];

        notes.forEach(note => {
            if (!note.hasBeenHit && 
                !currentActiveNotes.some(an => an.id === note.id) &&
                note.time >= elapsed && 
                note.time < elapsed + NOTE_PREVIEW_TIME)
            {
                console.log(`Potentially activating note: ID=${note.id}, Time=${note.time.toFixed(2)}, Elapsed=${elapsed.toFixed(2)}, PreviewTime=${NOTE_PREVIEW_TIME}`);
                const timeUntilHit = note.time - elapsed;
                const initialPosition = targetLineY - (timeUntilHit * calculatedSpeed);
                console.log(`Note ${note.id}: timeUntilHit=${timeUntilHit.toFixed(2)}, initialPosition=${initialPosition.toFixed(2)}, targetLineY=${targetLineY}, calculatedSpeed=${calculatedSpeed.toFixed(2)}`);
                if (initialPosition > -50) { 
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
    if (!currentSong || selectedMidiTrackIndex === null) {
        console.log("processEndOfGame: No current song or track index, cannot process.");
        // Attempt to resume background music if it was playing, as game might be ending unexpectedly
        if (wasBgMusicPlayingWhenGameStarted.current) {
            console.log("processEndOfGame: Resuming background music due to unexpected end/no song context.");
            playBackgroundMusic();
        }
        return; // Exit if no song context
    }

    const currentFinalScore = score;
    updateBoothState(boothId, { gamePlayed: true });
    console.log(`Processing end of game. Song: ${currentSong.title}, Track: ${selectedMidiTrackIndex}, Final score: ${currentFinalScore}, Current High Score for track: ${highScore}`);
    
    if (highScore === null || currentFinalScore > highScore) {
        console.log(`New high score detected for track ${selectedMidiTrackIndex}: ${currentFinalScore}`);
        setIsNewHighScore(true);
        setHighScore(currentFinalScore); // Update state first
        localStorage.setItem(`rythmGameHighScore_${boothId}_${currentSong.id}_${selectedMidiTrackIndex}`, currentFinalScore.toString());
        console.log(`Saved new high score for ${currentSong.title} - Track ${selectedMidiTrackIndex}: ${currentFinalScore}`);
    } else {
        setIsNewHighScore(false);
    }

    // Resume background music if it was playing
    if (wasBgMusicPlayingWhenGameStarted.current) {
        console.log("processEndOfGame: Game finished, resuming background music.");
        playBackgroundMusic();
    } else {
        console.log("processEndOfGame: Game finished, background music was not playing or state unclear.");
    }
  }, [score, highScore, boothId, currentSong, selectedMidiTrackIndex, updateBoothState, playBackgroundMusic, wasBgMusicPlayingWhenGameStarted]); // isNewHighScore removed as it's set inside

  // Update the ref whenever processEndOfGame changes
  useEffect(() => {
    processEndOfGameRef.current = processEndOfGame;
  }, [processEndOfGame]);

  // Main GameState Effect
  useEffect(() => {
    console.log(`[GameState Effect] Running for gameState: ${gameState}, Transport state: ${Tone.Transport.state}`);
    if (gameState === 'playing') {
        const wasPaused = Tone.Transport.state === 'paused';
        const pausedTime = Tone.Transport.seconds;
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
            console.log("[GameState Effect] Game is finished, calling processEndOfGameRef.current()");
            processEndOfGameRef.current(); // Call the ref here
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
            console.log("Cancelled game loop in main gameState effect cleanup.");
       }
       // We generally don't need to stop transport in cleanup if state transitions handle it,
       // UNLESS the component unmounts completely mid-game.
       // Tone.Transport is global, stopping it here might affect other things if not careful.
       // The stop logic within the effect for 'finished'/'idle' is usually sufficient.

       // Clear any pending game end timeout *during* cleanup
       if (gameEndTimeoutRef.current) {
           Tone.Transport.clear(gameEndTimeoutRef.current);
           gameEndTimeoutRef.current = null;
           console.log("Cleared game end schedule in main gameState effect cleanup.");
       }
    };
  }, [gameState, gameLoop]); // MODIFIED Dependency: Removed processEndOfGame

  const startGame = () => {
      // Can only start if a song and track are selected, and game is idle or finished
      if (currentSong && selectedMidiTrackIndex !== null && (gameState === 'idle' || gameState === 'finished')) {
           console.log(`[startGame] Current song: ${currentSong.title}, Track: ${selectedMidiTrackIndex}. Current state: ${gameState}, Transport state: ${Tone.Transport.state}. Resetting and setting state to playing...`);
           pauseBackgroundMusic(); // Pause background music
           wasBgMusicPlayingWhenGameStarted.current = wasBgMusicPlayingInitially; // Store initial state
           
            setScore(0);
            setCombo(0);
            setMultiplier(1);
            setGameTime(0); 
            setActiveNotes([]); // Clear visual notes from previous run
            setIsNewHighScore(false); // Reset for the new game attempt
            
            // Important: Reset hit status on the master list of notes for the selected track
            setNotes(prevNotes => prevNotes.map(n => ({ ...n, hasBeenHit: false, hitResult: null })));
            
            setHitFeedback({}); // Clear any previous hit feedback indicators
            
            setGameState('playing');
            console.log("[startGame] Set state to playing. Transport should start via useEffect.");
      } else {
        console.warn("[startGame] Conditions not met to start game.", { 
            hasSong: !!currentSong, 
            trackSelected: selectedMidiTrackIndex !== null,
            gameState 
        });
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
            // Music resumption is handled by processEndOfGame or the useEffect for 'finished' state
            // However, we ensure wasBgMusicPlayingWhenGameStarted is still accurate for processEndOfGame.
            // No need to call playBackgroundMusic directly here if setGameState('finished') triggers it.

            if (gameEndTimeoutRef.current) {
                Tone.Transport.clear(gameEndTimeoutRef.current);
                gameEndTimeoutRef.current = null;
                console.log("Cleared game end schedule due to manual stop.");
            }
            setGameState('finished');
            // processEndOfGame(); // processEndOfGame is now called in useEffect for 'finished' state if not already handled by natural song end.
            // The useEffect for 'finished' state will call processEndOfGame.
            // If processEndOfGame itself handles music resumption, that's fine.
            // The crucial part is that by setting state to 'finished', the game loop stops,
            // Tone.Transport stops (via useEffect for gameState), and then scores are processed.
            console.log('[stopGame] Set state to finished. Transport should stop via useEffect.');
        }
   };

  // Helper function to get an emoji/indicator for instrument type
  const getInstrumentIndicator = (trackInstrument: { name: string, family: string, percussion: boolean }): string => {
    const family = (trackInstrument.family || '').toLowerCase();
    const name = (trackInstrument.name || '').toLowerCase();

    if (trackInstrument.percussion || family.includes('drum') || family.includes('kit')) return '🥁'; // Drums
    if (family.includes('piano')) return '🎹';
    if (family.includes('organ')) return '🎹';
    if (family.includes('guitar')) return '🎸';
    if (family.includes('bass')) return '🎸'; // Often similar icon for bass guitar
    if (family.includes('synth')) {
        if (name.includes('pad')) return '☁️'; // Synth Pad
        if (name.includes('lead')) return '🌟'; // Synth Lead
        return ' synthesizer'; // Generic Synth
    }
    if (family.includes('strings') || family.includes('violin') || family.includes('cello')) return '🎻';
    if (family.includes('brass') || family.includes('trumpet') || family.includes('trombone') || family.includes('horn')) return '🎺';
    if (family.includes('reed') || family.includes('pipe') || family.includes('sax') || family.includes('flute') || family.includes('clarinet') || family.includes('oboe')) return '🎷'; // Woodwind/Pipe generic
    if (family.includes('chromatic percussion') || name.includes('vibraphone') || name.includes('xylophone') || name.includes('marimba') || name.includes('glockenspiel')) return '✨'; // Melodic Percussion
    if (name.includes('vocal') || name.includes('voice') || name.includes('choir') || name.includes('singer')) return '🎤';
    
    return '🎵'; // Generic note for others
  };

  // --- Game State Effects ---
  useEffect(() => {
    if (gameState === 'playing') {
      if (playerRef.current && playerRef.current.loaded && Tone.Transport.state !== 'started') {
        Tone.Transport.start();
        playerRef.current.start(Tone.now() + Tone.Transport.blockTime); // Start audio aligned with transport
        console.log("Transport and player started.");
      }
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    } else {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      if ((gameState === 'paused' || gameState === 'finished' || gameState === 'idle') && Tone.Transport.state === 'started') {
        Tone.Transport.pause();
        console.log("Transport paused due to game state change to:", gameState);
      }
    }
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameState, gameLoop]);

  useEffect(() => {
    if (gameState === 'finished') {
      console.log(`[RythmGame] Game finished for booth ${boothId}. Marked as played (via separate useEffect).`);
      updateBoothState(boothId, { gamePlayed: true });
    }
  }, [gameState, boothId, updateBoothState]); // Dependencies for this specific task

  // --- Render Logic ---
  return (
    <div className="rythm-game-overlay">
      <div className="rythm-game-container" ref={gameContainerRef}>
        <button className="rythm-game-close-button" onClick={handleCloseCleanup} disabled={gameState === 'playing'}>×</button>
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

        {/* --- Track Selection UI --- */} 
        {gameState === 'trackSelection' && currentSong && midiDataRef.current && (
            <div className="track-selection-container">
                <h3>Select a Track for "{currentSong.title}"</h3>
                <div className="track-list-scrollable">
                    {midiDataRef.current.tracks.map((track, index) => {
                        if (track.notes.length === 0) return null;
                        const indicator = getInstrumentIndicator(track.instrument);
                        return (
                            <button 
                                key={index} 
                                onClick={() => selectTrack(index)} 
                                className="track-select-button"
                                title={`${track.instrument.name} (${track.instrument.family}) - ${track.notes.length} notes`}
                            >
                                <span className="track-indicator">{indicator}</span>
                                <span className="track-name">{index + 1}. {track.name || 'Unnamed Track'}</span>
                                <span className="track-notes">({track.notes.length})</span>
                            </button>
                        );
                    })}
                </div>
                <div className="game-controls track-selection-controls">
                    <button onClick={() => { 
                        setCurrentSong(null); 
                        setSelectedMidiTrackIndex(null); 
                        midiDataRef.current = null; 
                        setNotes([]);
                        setActiveNotes([]);
                        setGameState('idle'); 
                        setHighScore(null);
                    }}>Change Song</button>
                </div>
            </div>
        )}

        {/* --- Gameplay Area (Only show if playing or paused) --- */} 
        {(gameState === 'playing' || gameState === 'paused') && gameContainerRef.current && currentSong && (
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

         {/* --- Start Button (when song loaded, track selected, and idle/finished) --- */} 
         {(gameState === 'idle' || gameState === 'finished') && currentSong && selectedMidiTrackIndex !== null && (
             <div className="game-controls">
                <button onClick={startGame}>Start "{currentSong.title}" (Track {selectedMidiTrackIndex + 1})</button>
                <button onClick={() => { 
                    setGameState('trackSelection'); 
                    setSelectedMidiTrackIndex(null); 
                    setNotes([]); 
                    setActiveNotes([]);
                    setHighScore(null); 
                }}>Change Track</button>
                <button onClick={() => { 
                    setCurrentSong(null); 
                    setSelectedMidiTrackIndex(null); 
                    midiDataRef.current = null; 
                    setNotes([]);
                    setActiveNotes([]);
                    setGameState('idle'); 
                    setHighScore(null);
                }}>Choose Another Song</button>
             </div>
         )}

         {/* --- Finished State Display --- */} 
         {gameState === 'finished' && currentSong && selectedMidiTrackIndex !== null && (
             <div className="game-results">
                 <h3>Game Over!</h3>
                 <p>Song: {currentSong.title}</p>
                 <p>Final Score: {score}</p>
                 {/* Display high score messages */} 
                 {isNewHighScore && <p className="new-high-score">✨ New High Score! ✨</p>}
                 {highScore !== null && !isNewHighScore && <p>High Score: {highScore}</p>}
             </div>
         )}

      </div>
    </div>
  );
};

export default RythmGame; 