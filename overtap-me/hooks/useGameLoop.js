// hooks/useGameLoop.js
import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Manages the countdown timer and game state.
 * * @param {number} initialDuration - Duration in seconds (default 10)
 * @param {function} onGameEnd - Callback function to run when timer hits 0
 */
export const useGameLoop = (initialDuration = 10, onGameEnd) => {
  const [timeLeft, setTimeLeft] = useState(initialDuration);
  const [isGameActive, setIsGameActive] = useState(false);
  const [isGameFinished, setIsGameFinished] = useState(false);
  
  // Use a ref for the interval to clear it easily
  const timerRef = useRef(null);

  const startGame = useCallback(() => {
    if (isGameActive || isGameFinished) return;

    setIsGameActive(true);
    setTimeLeft(initialDuration);

    timerRef.current = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          // Timer finished
          clearInterval(timerRef.current);
          handleFinish();
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);
  }, [initialDuration, isGameActive, isGameFinished]);

  const handleFinish = () => {
    setIsGameActive(false);
    setIsGameFinished(true);
    
    // Trigger the callback (e.g., calculate results, upload score to Firebase)
    if (onGameEnd) {
      onGameEnd();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Reset function for 'Play Again' logic
  const resetGame = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsGameActive(false);
    setIsGameFinished(false);
    setTimeLeft(initialDuration);
  };

  return {
    timeLeft,
    isGameActive,
    isGameFinished,
    startGame,
    resetGame
  };
};