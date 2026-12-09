
import { useState } from "react";
import { Chess } from "chess.js";
import useMoveSound from "./useMoveSound";

export function usePuzzle(puzzle) {
  const playSound = useMoveSound();
  const [game, setGame] = useState(
    () => new Chess(puzzle.fen)
  );

  const [feedback, setFeedback] = useState("");
  const [completed, setCompleted] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);

  const checkMove = (from, to) => {
    if (completed) return false;

    const nextGame = new Chess(game.fen());

    try {
      const move = nextGame.move({
        from,
        to,
        promotion: "q",
      });

      if (!move) return false;

      const expectedMove = puzzle.solution[0];

      if (move.san !== expectedMove) {
        setFeedback("Incorrect move. Try again!");
        return false;
      }

      setGame(nextGame);
      setCompleted(true);
      setFeedback("Excellent! Puzzle solved!");
      playSound("gameEnd");
      return true;
    } catch {
      return false;
    }
  };

  const showHint = () => {
    setHintVisible(true);
  };

  const resetPuzzle = () => {
    setGame(new Chess(puzzle.fen));
    setFeedback("");
    setCompleted(false);
    setHintVisible(false);
  };

  return {
    game,
    feedback,
    completed,
    hintVisible,
    checkMove,
    showHint,
    resetPuzzle,
  };
}
