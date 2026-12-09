
import { useState } from "react";
import { Chessboard } from "react-chessboard";
import { puzzles } from "../data/puzzle";
import { usePuzzle } from "../hooks/usepuzzle";
import "./puzzle.css";

function PuzzleGame({ puzzle, onNext }) {
  const {
    game,
    feedback,
    completed,
    hintVisible,
    checkMove,
    showHint,
    resetPuzzle,
  } = usePuzzle(puzzle);

  return (
    <div className="puzzle-layout">
      <div className="puzzle-board">
        <Chessboard
          options={{
            position: game.fen(),
            boardOrientation: "white",
            allowDragging: !completed,
            onPieceDrop: ({ sourceSquare, targetSquare }) =>
              checkMove(sourceSquare, targetSquare),
          }}
        />
      </div>

      <div className="puzzle-details">
        <p className="eyebrow">CHESS PUZZLE</p>
        <h2>{puzzle.title}</h2>

        <p>{puzzle.description}</p>

        <div className="puzzle-meta">
          <span>{puzzle.difficulty}</span>
          <span>{puzzle.points} points</span>
        </div>

        {feedback && (
          <p className={completed ? "correct" : "incorrect"}>
            {feedback}
          </p>
        )}

        {hintVisible && (
          <div className="hint">
            Hint: {puzzle.hint}
          </div>
        )}

        <button onClick={showHint}>
          Show Hint
        </button>

        <button onClick={resetPuzzle}>
          Reset Puzzle
        </button>

        {completed && (
          <button onClick={onNext}>
            Next Puzzle
          </button>
        )}
      </div>
    </div>
  );
}

export default function Puzzle() {
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentPuzzle = puzzles[currentIndex];

  const nextPuzzle = () => {
    setCurrentIndex((index) => (index + 1) % puzzles.length);
  };

  return (
    <main className="puzzle-page">
      <h1>Chess Puzzle Arena</h1>
      <p>Train your mind. Improve your chess skills.</p>

      <PuzzleGame
        key={currentPuzzle.id}
        puzzle={currentPuzzle}
        onNext={nextPuzzle}
      />

      <p>
        Puzzle {currentIndex + 1} / {puzzles.length}
      </p>
    </main>
  );
}
