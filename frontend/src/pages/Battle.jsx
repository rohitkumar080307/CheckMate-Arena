import ChessClock from "../components/ChessClock";
import "../components/ChessClock.css";
import { useEffect, useRef, useState } from "react";
import { Chessboard } from "react-chessboard";
import useMoveSound, { getMoveSoundType } from "../hooks/useMoveSound";
import { createGameSocket } from "../services/socket";
import "./Battle.css";

function Battle() {
  const socketRef = useRef(null);
  const previousMoveCountRef = useRef(0);
  const previousGameStatusRef = useRef(null);

  const [socketReady, setSocketReady] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [playerColor, setPlayerColor] = useState(null);
  const [gameState, setGameState] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState(() =>
    localStorage.getItem("token")
      ? ""
      : "Please login before playing multiplayer.",
  );
  
  const [clocks, setClocks] = useState({
    white: 300000,
    black: 300000,
    activeColor: "w",
    paused: true,
  });

  const playSound = useMoveSound();

  // CONNECT SOCKET
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) return;

    const socket = createGameSocket(token);

    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketReady(true);
      setError("");
      setMessage("Connected to CheckMate Arena.");
    });

    socket.on("connect_error", (err) => {
      setSocketReady(false);
      setError(err.message || "Connection failed.");
    });

    socket.on("disconnect", () => {
      setSocketReady(false);
      setMessage("Connection lost. Trying to reconnect...");
    });

    socket.on("clock:update", (data) => {
      setClocks(data);
    });

    socket.on("room-state", (state) => {
      const moves = Array.isArray(state.history) ? state.history : [];
      const previousStatus = previousGameStatusRef.current;

      if (state.status === "finished" && previousStatus !== "finished") {
        playSound("gameEnd");
      } else if (moves.length > previousMoveCountRef.current) {
        playSound(
          getMoveSoundType(
            { san: moves[moves.length - 1] },
            { isCheck: state.isCheck },
          ),
        );
      }

      previousMoveCountRef.current = moves.length;
      previousGameStatusRef.current = state.status;
      setGameState(state);
      setRoomCode(state.roomCode);
      if (state.clock) {
        setClocks(state.clock);
      }
    });

    socket.on("opponent-disconnected", (data) => {
      setMessage(data.message);
    });

    socket.connect();

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [playSound]);

  // CREATE ROOM
  const createRoom = () => {
    const socket = socketRef.current;

    if (!socket?.connected) {
      setError("Connect to the server first.");
      return;
    }

    setError("");

    socket.emit("create-room", (response) => {
      if (!response.success) {
        setError(response.message);
        return;
      }

      setRoomCode(response.room.roomCode);
      setPlayerColor(response.color);
      setGameState(response.room);

      setMessage("Room created. Share the code with your friend.");
    });
  };

  // JOIN ROOM
  const joinRoom = () => {
    const socket = socketRef.current;

    if (!socket?.connected) {
      setError("Connect to the server first.");
      return;
    }

    if (!roomCodeInput.trim()) {
      setError("Please enter a room code.");
      return;
    }

    setError("");

    socket.emit(
      "join-room",
      {
        roomCode: roomCodeInput,
      },
      (response) => {
        if (!response.success) {
          setError(response.message);
          return;
        }

        setRoomCode(response.room.roomCode);
        setPlayerColor(response.color);
        setGameState(response.room);

        setMessage("You joined the game successfully!");
      },
    );
  };

  // MAKE MOVE
  const makeMove = (sourceSquare, targetSquare) => {
    const socket = socketRef.current;

    if (!socket?.connected || !gameState) {
      return false;
    }

    if (gameState.status !== "playing" || !playerColor) {
      return false;
    }

    const currentTurn = gameState.turn === "w" ? "white" : "black";

    if (currentTurn !== playerColor) {
      setMessage("Wait for your opponent's move.");
      return false;
    }

    socket.emit(
      "make-move",
      {
        roomCode,
        from: sourceSquare,
        to: targetSquare,
        promotion: "q",
      },
      (response) => {
        if (!response.success) {
          setError(response.message);
        } else {
          setError("");
          setMessage(`Move played: ${response.move}`);
        }
      },
    );

    return true;
  };

  // RESIGN GAME
  const resignGame = () => {
    if (!roomCode || gameState?.status !== "playing") {
      return;
    }

    const confirmed = window.confirm("Are you sure you want to resign?");

    if (!confirmed) return;

    socketRef.current.emit("resign-game", { roomCode }, (response) => {
      if (!response.success) {
        setError(response.message);
      }
    });
  };

  // LEAVE ROOM
  const leaveRoom = () => {
    if (socketRef.current?.connected && roomCode) {
      socketRef.current.emit("leave-room", { roomCode }, () => {
        setRoomCode("");
        setPlayerColor(null);
        setGameState(null);
        setMessage("You left the room.");
        setError("");
      });
    }
  };

  const getStatus = () => {
    if (!gameState) return "Create or join a room";

    if (gameState.status === "waiting") {
      return "Waiting for opponent...";
    }

    if (gameState.status === "finished") {
      if (gameState.result?.winner === null) {
        return `Game Drawn: ${gameState.result.reason}`;
      }

      return `${gameState.result.winner.toUpperCase()} wins by ${
        gameState.result.reason
      }`;
    }

    return gameState.turn === "w" ? "White's turn" : "Black's turn";
  };

  const whiteName = gameState?.players.white?.username || "Waiting...";

  const blackName = gameState?.players.black?.username || "Waiting...";

  return (
    <div className="battle-page">
      <header className="battle-header">
        <h1>CheckMate Arena</h1>
        <p>Real-time multiplayer chess</p>

        <span
          className={socketReady ? "connection online" : "connection offline"}
        >
          {socketReady ? "● Connected" : "● Disconnected"}
        </span>
      </header>

      <main className="battle-container">
        {!gameState && (
          <section className="room-panel">
            <h2>Play Online</h2>

            <button onClick={createRoom} disabled={!socketReady}>
              Create New Room
            </button>

            <div className="room-divider">OR</div>

            <input
              type="text"
              placeholder="Enter room code"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
              maxLength={6}
            />

            <button onClick={joinRoom} disabled={!socketReady}>
              Join Room
            </button>
          </section>
        )}

        {roomCode && (
          <section className="room-info">
            <h3>Room Code: {roomCode}</h3>

            <button onClick={() => navigator.clipboard.writeText(roomCode)}>
              Copy Code
            </button>

            <p>
              You are playing as: <strong>{playerColor || "Unknown"}</strong>
            </p>
          </section>
        )}

        {gameState && (
          <section className="game-layout">
            <div className="chess-area">
              <div className="player-card">
                <span>♟ Black</span>
                <strong>{blackName}</strong>
              </div>

              <ChessClock
                player="Black"
                time={clocks.black}
                active={clocks.activeColor === "b" && !clocks.paused}
              />

              <div className="board-wrapper">
                <Chessboard
                  options={{
                    position: gameState.fen,
                    boardOrientation: playerColor || "white",
                    onPieceDrop: ({ sourceSquare, targetSquare }) =>
                      makeMove(sourceSquare, targetSquare),
                    allowDragging:
                      gameState.status === "playing" &&
                      playerColor ===
                        (gameState.turn === "w" ? "white" : "black"),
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

              <div className="player-card">
                <span>♙ White</span>
                <strong>{whiteName}</strong>
              </div>

              <ChessClock
                player="White"
                time={clocks.white}
                active={clocks.activeColor === "w" && !clocks.paused}
              />

              <div className="game-status">
                {getStatus()}
                {gameState.isCheck && gameState.status === "playing" && (
                  <strong> — CHECK!</strong>
                )}
              </div>

              {gameState.status === "playing" && (
                <button className="resign-button" onClick={resignGame}>
                  Resign Game
                </button>
              )}

              <button className="leave-button" onClick={leaveRoom}>
                Leave Room
              </button>
            </div>

            <aside className="move-panel">
              <h2>Move History</h2>

              {gameState.history.length === 0 ? (
                <p>No moves yet.</p>
              ) : (
                <ol>
                  {gameState.history.map((move, index) => (
                    <li key={index}>{move}</li>
                  ))}
                </ol>
              )}
            </aside>
          </section>
        )}

        {message && <p className="battle-message">{message}</p>}

        {error && <p className="battle-error">{error}</p>}
      </main>
    </div>
  );
}

export default Battle;
