
import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import useMoveSound, { getMoveSoundType } from "../hooks/useMoveSound";
import "./Computer.css";

const ENGINE_URL = "/engine/stockfish-19-lite-single.js";

const LEVELS = {
  Easy: { skill: 2, depth: 5 },
  Medium: { skill: 8, depth: 10 },
  Hard: { skill: 15, depth: 14 },
};

function Computer() {
  const gameRef = useRef(new Chess());
  const workerRef = useRef(null);
  const engineReadyRef = useRef(false);
  const thinkingRef = useRef(false);

  const [fen, setFen] = useState(() => new Chess().fen());
  const [difficulty, setDifficulty] = useState("Medium");
  const [engineReady, setEngineReady] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [message, setMessage] = useState("Your turn. You play White.");
  const [moveCount, setMoveCount] = useState(0);
  const playSound = useMoveSound();

  // CREATE STOCKFISH WORKER
  useEffect(() => {
    const worker = new Worker(ENGINE_URL);

    workerRef.current = worker;

    worker.onmessage = (event) => {
      const line = String(event.data);

      if (line === "uciok") {
        worker.postMessage("isready");
      }

      if (line === "readyok") {
        engineReadyRef.current = true;
        setEngineReady(true);
      }

      if (line.startsWith("bestmove")) {
        const bestMove = line.split(" ")[1];

        thinkingRef.current = false;
        setThinking(false);

        if (!bestMove || bestMove === "0000") {
          return;
        }

        const from = bestMove.slice(0, 2);
        const to = bestMove.slice(2, 4);
        const promotion = bestMove[4] || "q";

        const game = gameRef.current;

        if (game.turn() !== "b" || game.isGameOver()) {
          return;
        }

        try {
          const move = game.move({
            from,
            to,
            promotion,
          });

          if (!move) return;

          setFen(game.fen());
          setMoveCount((count) => count + 1);
          playSound(
            getMoveSoundType(move, {
              isGameOver: game.isGameOver(),
              isCheck: game.isCheck(),
            }),
          );

          if (game.isCheckmate()) {
            setMessage("Checkmate! Computer wins.");
          } else if (game.isDraw()) {
            setMessage("Game drawn!");
          } else {
            setMessage(
              game.isCheck()
                ? "Check! Your turn."
                : "Computer played. Your turn."
            );
          }
        } catch (error) {
          console.error("Engine move error:", error);
          setMessage("Could not apply computer move.");
        }
      }
    };

    worker.onerror = (error) => {
      console.error("Stockfish worker error:", error);
      setMessage("Engine failed to load. Check engine files.");
    };

    worker.postMessage("uci");

    return () => {
      worker.terminate();
      workerRef.current = null;
      engineReadyRef.current = false;
    };
  }, [playSound]);

  // COMPUTER TURN
  useEffect(() => {
    const game = new Chess(fen);

    if (
      !engineReady ||
      game.turn() !== "b" ||
      game.isGameOver() ||
      thinkingRef.current
    ) {
      return;
    }

    const worker = workerRef.current;

    if (!worker) return;

    thinkingRef.current = true;
    setThinking(true);
    setMessage("Computer is thinking...");

    const level = LEVELS[difficulty];

    worker.postMessage(
      `setoption name Skill Level value ${level.skill}`
    );

    worker.postMessage(`position fen ${game.fen()}`);

    worker.postMessage(`go depth ${level.depth}`);
  }, [fen, engineReady, difficulty, playSound]);

  // HUMAN MOVE
  const onPieceDrop = ({ sourceSquare, targetSquare }) => {
    const game = gameRef.current;

    if (
      !engineReady ||
      thinkingRef.current ||
      game.turn() !== "w" ||
      game.isGameOver()
    ) {
      return false;
    }

    try {
      const move = game.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: "q",
      });

      if (!move) return false;

      setFen(game.fen());
      setMoveCount((count) => count + 1);
      playSound(
        getMoveSoundType(move, {
          isGameOver: game.isGameOver(),
          isCheck: game.isCheck(),
        }),
      );

      if (game.isCheckmate()) {
        setMessage("Checkmate! You win!");
      } else if (game.isDraw()) {
        setMessage("Game drawn!");
      } else {
        setMessage(
          game.isCheck()
            ? "Check! Computer's turn."
            : "Move played. Computer's turn."
        );
      }

      return true;
    } catch {
      return false;
    }
  };

  // RESTART GAME
  const restartGame = () => {
    workerRef.current?.postMessage("stop");

    thinkingRef.current = false;
    setThinking(false);

    const newGame = new Chess();

    gameRef.current = newGame;
    setFen(newGame.fen());
    setMoveCount(0);

    setMessage("New game started. Your turn.");
  };

  const renderedGame = new Chess(fen);

  return (
    <main className="computer-page">
      <header className="computer-header">
        <h1>Play vs Computer</h1>
        <p>Challenge Stockfish AI</p>
      </header>

      <section className="computer-layout">
        <div className="computer-board-area">
          <div className="computer-player">
            <span>♟ Stockfish AI (Black)</span>
            <span>{thinking ? "Thinking..." : "Ready"}</span>
          </div>

          <div className="computer-board">
            <Chessboard
              options={{
                position: fen,
                boardOrientation: "white",
                onPieceDrop,
                allowDragging:
                  engineReady &&
                  !thinking &&
                  renderedGame.turn() === "w" &&
                  !renderedGame.isGameOver(),
                darkSquareStyle: {
                  backgroundColor: "#779656",
                },
                lightSquareStyle: {
                  backgroundColor: "#eeeed2",
                },
                animationDuration: 200,
              }}
            />
          </div>

          <div className="computer-player">
            <span>♙ You (White)</span>
            <span>Your move</span>
          </div>
        </div>

        <aside className="computer-panel">
          <h2>Game Settings</h2>

          <label htmlFor="difficulty">Difficulty</label>

          <select
            id="difficulty"
            value={difficulty}
            onChange={(event) =>
              setDifficulty(event.target.value)
            }
            disabled={thinking}
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <div className="engine-status">
            Engine: {engineReady ? "Ready" : "Loading..."}
          </div>

          <div className="computer-message">
            {message}
          </div>

          <div className="computer-stats">
            <p>Moves played: {moveCount}</p>
            <p>Turn: {renderedGame.turn() === "w" ? "White" : "Black"}</p>
            <p>Check: {renderedGame.isCheck() ? "Yes" : "No"}</p>
          </div>

          <button
            className="restart-game"
            onClick={restartGame}
          >
            New Game
          </button>
        </aside>
      </section>
    </main>
  );
}

export default Computer;