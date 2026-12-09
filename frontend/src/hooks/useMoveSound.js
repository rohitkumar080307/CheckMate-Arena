
import { useCallback, useEffect } from "react";

const sounds = {
  move: "/sounds/move.mp3",
  capture: "/sounds/capture.mp3",
  check: "/sounds/check.mp3",
  castle: "/sounds/castle.mp3",
  gameEnd: "/sounds/game-end.mp3",
};

const audioCache = new Map();

const preloadSounds = () => {
  Object.entries(sounds).forEach(([type, source]) => {
    if (audioCache.has(type)) return;

    const audio = new Audio(source);
    audio.preload = "auto";
    audio.volume = 0.6;
    audioCache.set(type, audio);
    audio.load();
  });
};

export const getMoveSoundType = (
  move,
  { isGameOver = false, isCheck = false } = {},
) => {
  if (isGameOver) return "gameEnd";
  if (isCheck) return "check";
  if (move.san.startsWith("O-O")) return "castle";
  if (move.captured || move.san.includes("x")) return "capture";
  return "move";
};

export default function useMoveSound() {
  useEffect(() => {
    preloadSounds();
  }, []);

  const playSound = useCallback((type) => {
    if (!sounds[type]) return;

    const audio = audioCache.get(type);
    if (!audio) return;

    audio.currentTime = 0;
    audio.play().catch((error) => {
      if (error.name !== "NotAllowedError") {
        console.warn(`Could not play ${type} sound:`, error);
      }
    });
  }, []);

  return playSound;
}
