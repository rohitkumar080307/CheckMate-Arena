import Computer from "./pages/Computer";
import Profile from "./pages/profile";
import Leaderboard from "./pages/Leaderboard";
import GameHistory from "./pages/GameHistory";
import Puzzle from "./pages/puzzle";
import Battle from "./pages/Battle";
import Login from "./pages/login";
import Register from "./pages/register";
import { useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import useMoveSound, { getMoveSoundType } from "./hooks/useMoveSound";
import {
  RotateCcw,
  Undo2,
  Crown,
  History,
  CircleDot,
  Trophy,
  Zap,
  UserRound,
} from "lucide-react";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("home");
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );
  const [authReturnPage, setAuthReturnPage] = useState("home");
  const [game, setGame] = useState(new Chess());
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState("White's turn");
  const playSound = useMoveSound();

  const openPage = (page) => {
    const protectedPages = ["battle", "profile", "leaderboard", "history"];

    if (protectedPages.includes(page) && !isAuthenticated) {
      setAuthReturnPage(page);
      setActivePage("login");
      return;
    }

    if (page === "login" || page === "register") {
      setAuthReturnPage("home");
    }

    setActivePage(page);
  };

  const finishAuthentication = () => {
    setIsAuthenticated(true);
    setActivePage(authReturnPage);
  };

  const signOut = () => {
    localStorage.removeItem("token");
    setIsAuthenticated(false);
    setAuthReturnPage("home");
    setActivePage("login");
  };

  if (activePage === "login" || activePage === "register") {
    const AuthPage = activePage === "login" ? Login : Register;

    return (
      <>
        <button onClick={() => setActivePage("home")} className="back-home-btn">
          ← Back to Home
        </button>
        <AuthPage
          onAuthenticated={finishAuthentication}
          onSwitch={() =>
            setActivePage(activePage === "login" ? "register" : "login")
          }
        />
      </>
    );
  }

  if (activePage === "puzzle") {
    return (
      <>
        <button onClick={() => setActivePage("home")} className="back-home-btn">
          ← Back to Home
        </button>
        <Puzzle />
      </>
    );
  }

  if (activePage === "computer") {
    return (
      <>
        <button onClick={() => setActivePage("home")} className="back-home-btn">
          ← Back to Home
        </button>
        <Computer />
      </>
    );
  }

  if (["battle", "profile", "leaderboard", "history"].includes(activePage)) {
    return (
      <>
        <button onClick={() => setActivePage("home")} className="back-home-btn">
          ← Back to Home
        </button>
        {activePage === "battle" && <Battle />}
        {activePage === "profile" && <Profile />}
        {activePage === "leaderboard" && <Leaderboard />}
        {activePage === "history" && <GameHistory />}
      </>
    );
  }

  const updateStatus = (chess) => {
    if (chess.isCheckmate()) {
      setStatus(
        `${chess.turn() === "w" ? "Black" : "White"} wins by checkmate!`,
      );
    } else if (chess.isDraw()) {
      setStatus("Game drawn!");
    } else if (chess.isCheck()) {
      setStatus(`${chess.turn() === "w" ? "White" : "Black"} is in check!`);
    } else {
      setStatus(chess.turn() === "w" ? "White's turn" : "Black's turn");
    }
  };

  const cloneWithHistory = (chess) => {
    const copy = new Chess();

    for (const move of chess.history()) {
      copy.move(move);
    }

    return copy;
  };

  const makeMove = (sourceSquare, targetSquare) => {
    const nextGame = cloneWithHistory(game);

    try {
      const move = nextGame.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: "q",
      });

      if (!move) return false;

      setGame(nextGame);
      setHistory(nextGame.history());
      updateStatus(nextGame);
      playSound(
        getMoveSoundType(move, {
          isGameOver: nextGame.isGameOver(),
          isCheck: nextGame.isCheck(),
        }),
      );

      return true;
    } catch {
      return false;
    }
  };

  const undoMove = () => {
    const nextGame = cloneWithHistory(game);
    const undone = nextGame.undo();

    if (!undone) return;

    setGame(nextGame);
    setHistory(nextGame.history());
    updateStatus(nextGame);
  };

  const restartGame = () => {
    const newGame = new Chess();

    setGame(newGame);
    setHistory([]);
    setStatus("White's turn");
  };

  const movePairs = [];

  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({
      number: i / 2 + 1,
      white: history[i],
      black: history[i + 1] || "",
    });
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <div className="brand-icon">
            <Crown size={25} />
          </div>
          <div>
            <h2>CheckMate Arena</h2>
            <span>Think Smart. Play Better.</span>
          </div>
        </div>

        <div className="nav-right">
          <span className="online-dot"></span>
          <span>Local Game</span>
          <div className="nav-actions">
            {isAuthenticated ? (
              <button className="nav-auth-btn" onClick={signOut}>
                Sign out
              </button>
            ) : (
              <>
                <button
                  className="nav-auth-btn"
                  onClick={() => openPage("login")}
                >
                  Sign in
                </button>
                <button
                  className="nav-auth-btn nav-auth-primary"
                  onClick={() => openPage("register")}
                >
                  Create account
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <nav className="arena-switcher" aria-label="Game modes and navigation">
        <button
          onClick={() => openPage("computer")}
          className={`arena-btn ${
            activePage === "computer" ? "arena-btn-active" : "arena-btn-idle"
          }`}
        >
          🤖 Play vs Computer
        </button>

        <button
          onClick={() => openPage("puzzle")}
          className={`arena-btn ${
            activePage === "puzzle" ? "arena-btn-active" : "arena-btn-idle"
          }`}
        >
          🧩 Play Chess Puzzles
        </button>

        <button
          onClick={() => openPage("battle")}
          className={`arena-btn ${
            activePage === "battle" ? "arena-btn-active" : "arena-btn-idle"
          }`}
        >
          ⚔️ Play Online
        </button>

        <button
          onClick={() => openPage("profile")}
          className={`arena-btn arena-nav-btn ${
            activePage === "profile" ? "arena-btn-active" : "arena-btn-idle"
          }`}
        >
          <UserRound size={16} /> Profile
        </button>

        <button
          onClick={() => openPage("leaderboard")}
          className={`arena-btn arena-nav-btn ${
            activePage === "leaderboard" ? "arena-btn-active" : "arena-btn-idle"
          }`}
        >
          <Trophy size={16} /> Leaderboard
        </button>

        <button
          onClick={() => openPage("history")}
          className={`arena-btn arena-nav-btn ${
            activePage === "history" ? "arena-btn-active" : "arena-btn-idle"
          }`}
        >
          <History size={16} /> Game History
        </button>
      </nav>

      <main className="main-content">
        <section className="intro">
          <div>
            <p className="eyebrow">CHESS BATTLE ARENA</p>
            <h1>
              Master the <span>Board.</span>
            </h1>
            <p className="subtitle">
              Challenge your mind. Make every move count.
            </p>
          </div>
          <div className="rank">
            <Trophy size={20} />
            <span>Beginner Arena</span>
          </div>
        </section>

        <section className="game-layout">
          <div className="board-section">
            <div className="player-card">
              <div className="avatar black-avatar">♟</div>
              <div className="player-info">
                <strong>Black Player</strong>
                <span>Opponent</span>
              </div>
              <span className="player-color">BLACK</span>
            </div>

            <div className="board-container">
              <Chessboard
                options={{
                  position: game.fen(),
                  onPieceDrop: ({ sourceSquare, targetSquare }) =>
                    makeMove(sourceSquare, targetSquare),
                  boardOrientation: "white",
                  allowDragging: !game.isGameOver(),
                  darkSquareStyle: { backgroundColor: "#779656" },
                  lightSquareStyle: { backgroundColor: "#eeeed2" },
                  animationDuration: 200,
                }}
              />
            </div>

            <div className="player-card">
              <div className="avatar white-avatar">♙</div>
              <div className="player-info">
                <strong>White Player</strong>
                <span>You</span>
              </div>
              <span className="player-color">WHITE</span>
            </div>
          </div>

          <aside className="game-sidebar">
            <div className="sidebar-heading">
              <div>
                <p className="eyebrow">LIVE MATCH</p>
                <h2>Game Panel</h2>
              </div>
              <Zap color="#d6a44b" />
            </div>

            <div className="status-card">
              <CircleDot size={17} color="#d6a44b" />
              <div>
                <span>GAME STATUS</span>
                <strong>{status}</strong>
              </div>
            </div>

            <div className="action-buttons">
              <button className="primary-btn" onClick={restartGame}>
                <RotateCcw size={17} /> New Game
              </button>
              <button
                className="secondary-btn"
                onClick={undoMove}
                disabled={history.length === 0}
              >
                <Undo2 size={17} /> Undo Move
              </button>
            </div>

            <div className="history-panel">
              <div className="history-heading">
                <History size={18} />
                <h3>Move History</h3>
              </div>

              <div className="history-list">
                {movePairs.length === 0 ? (
                  <p className="empty-history">Your moves will appear here.</p>
                ) : (
                  movePairs.map((move) => (
                    <div className="move-row" key={move.number}>
                      <span>{move.number}.</span>
                      <strong>{move.white}</strong>
                      <strong>{move.black}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="tip-card">
              <strong>♟ Chess Tip</strong>
              <p>
                Control the center of the board and develop your pieces early.
              </p>
            </div>
          </aside>
        </section>
      </main>

      <footer>
        CheckMate Arena © 2026 · Built by Rohit with React & chess.js
      </footer>
    </div>
  );
}

export default App;
