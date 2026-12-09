const Game = require("../models/game");
const User = require("../models/User");
const { Chess } = require("chess.js");
const crypto = require("crypto");
const { getClockTime } = require("../utils/chessClock");
const {
  initializeRoomClock,
  broadcastClock,
  startClockBroadcast,
  handleClockMove,
  stopRoomClock,
  resumeRoomClock,
} = require("../utils/clockManager");

const TIME_CONTROLS = require("../config/timeControls");

const rooms = new Map();

const generateRoomCode = () => {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
};

const getGameState = (room) => ({
  roomCode: room.code,
  fen: room.chess.fen(),
  pgn: room.chess.pgn(),
  turn: room.chess.turn(),
  players: {
    white: room.players.white
      ? { username: room.players.white.username }
      : null,
    black: room.players.black
      ? { username: room.players.black.username }
      : null,
  },
  status: room.status,
  result: room.result,
  isCheck: room.chess.isCheck(),
  isCheckmate: room.chess.isCheckmate(),
  isDraw: room.chess.isDraw(),
  isStalemate: room.chess.isStalemate(),
  history: room.chess.history(),
  clock: room.clock
    ? (() => {
        const times = getClockTime(room.clock);
        return {
          white: times.white,
          black: times.black,
          activeColor: room.clock.activeColor,
          paused: room.clock.paused,
        };
      })()
    : null,
});

const emitRoomState = (io, room) => {
  io.to(room.code).emit("room-state", getGameState(room));
};

const getPlayerColor = (room, userId) => {
  if (room.players.white?.userId === userId) return "white";
  if (room.players.black?.userId === userId) return "black";
  return null;
};

const saveCompletedGame = async (room) => {
  if (room.status !== "finished" || room.saved) {
    return;
  }

  // Prevent duplicate save attempts in this server process
  room.saved = true;

  try {
    const whiteId = room.players.white.userId;
    const blackId = room.players.black.userId;

    const result = room.result.winner;
    const winnerId =
      result === "white" ? whiteId : result === "black" ? blackId : null;

    await Game.create({
      roomCode: room.code,
      white: whiteId,
      black: blackId,
      winner: winnerId,
      result: result || "draw",
      reason: room.result.reason,
      pgn: room.chess.pgn(),
      moves: room.chess.history(),
      finalFen: room.chess.fen(),
    });

    const whiteUpdate = {
      $inc: {
        gamesPlayed: 1,
        ...(result === "white"
          ? { gamesWon: 1 }
          : result === "black"
            ? { gamesLost: 1 }
            : { gamesDrawn: 1 }),
      },
    };

    const blackUpdate = {
      $inc: {
        gamesPlayed: 1,
        ...(result === "black"
          ? { gamesWon: 1 }
          : result === "white"
            ? { gamesLost: 1 }
            : { gamesDrawn: 1 }),
      },
    };

    await Promise.all([
      User.updateOne({ _id: whiteId }, whiteUpdate),
      User.updateOne({ _id: blackId }, blackUpdate),
    ]);

    console.log("Game saved and player stats updated:", room.code);
  } catch (error) {
    room.saved = false;
    console.error("Game saving failed:", error.message);
  }
};

const registerGameSockets = (io) => {
  io.on("connection", (socket) => {
    console.log("User connected:", socket.userId);

    // CREATE ROOM
    socket.on("create-room", (payload, callback) => {
      try {
        if (typeof payload === "function") {
          callback = payload;
          payload = {};
        }

        const existingRoom = [...rooms.values()].find(
          (room) =>
            room.players.white?.userId === socket.userId ||
            room.players.black?.userId === socket.userId,
        );

        if (existingRoom) {
          return callback({
            success: false,
            message: "You are already in a game room.",
          });
        }

        const code = generateRoomCode();

        const room = {
          code,
          chess: new Chess(),
          players: {
            white: {
              userId: socket.userId,
              username: socket.username,
            },
            black: null,
          },
          status: "waiting",
          result: null,
          saved: false,
        };
        const timeControl = payload?.timeControl;
        const selectedControl =
          TIME_CONTROLS[timeControl] || TIME_CONTROLS.blitz;

        initializeRoomClock(room, selectedControl);

        rooms.set(code, room);

        socket.join(code);
        socket.data.roomCode = code;

        callback({
          success: true,
          room: getGameState(room),
          color: "white",
        });

        emitRoomState(io, room);
      } catch (error) {
        callback({
          success: false,
          message: "Could not create room.",
        });
      }
    });

    // JOIN ROOM
    socket.on("join-room", (payload, callback) => {
      try {
        if (!payload || typeof payload !== "object") {
          return callback({
            success: false,
            message: "Invalid join request.",
          });
        }

        const { roomCode } = payload;
        const code = roomCode?.trim().toUpperCase();
        const room = rooms.get(code);

        if (!room) {
          return callback({
            success: false,
            message: "Room not found.",
          });
        }

        if (room.status !== "waiting") {
          return callback({
            success: false,
            message: "Room is not available.",
          });
        }

        if (room.players.white?.userId === socket.userId) {
          return callback({
            success: false,
            message: "You cannot join your own room as opponent.",
          });
        }

        if (room.players.black) {
          return callback({
            success: false,
            message: "Room is full.",
          });
        }

        room.players.black = {
          userId: socket.userId,
          username: socket.username,
        };

        room.status = "playing";
        room.clockStarted = true;

        socket.join(code);
        socket.data.roomCode = code;

        resumeRoomClock(io, code, room, (timedOutColor) => {
          const winner = timedOutColor === "w" ? "black" : "white";

          room.status = "finished";
          room.result = {
            winner,
            reason: "timeout",
          };
          stopRoomClock(room);
          saveCompletedGame(room);
          emitRoomState(io, room);
        });

        callback({
          success: true,
          room: getGameState(room),
          color: "black",
        });

        emitRoomState(io, room);
      } catch (error) {
        callback({
          success: false,
          message: "Could not join room.",
        });
      }
    });

    // MAKE MOVE
    socket.on(
      "make-move",
      async ({ roomCode, from, to, promotion }, callback) => {
        try {
          const code = roomCode?.trim().toUpperCase();
          const room = rooms.get(code);

          if (!room || socket.data.roomCode !== code) {
            return callback({
              success: false,
              message: "Room not found or not joined.",
            });
          }

          if (room.status !== "playing") {
            return callback({
              success: false,
              message: "Game is not active.",
            });
          }

          const color = getPlayerColor(room, socket.userId);

          if (!color) {
            return callback({
              success: false,
              message: "You are not a player in this room.",
            });
          }

          const expectedColor = room.chess.turn() === "w" ? "white" : "black";

          if (color !== expectedColor) {
            return callback({
              success: false,
              message: "It is not your turn.",
            });
          }

          const move = room.chess.move({
            from,
            to,
            promotion: promotion || "q",
          });

          if (!move) {
            return callback({
              success: false,
              message: "Illegal move.",
            });
          }

          const movedColor = color === "white" ? "w" : "b";
          const clockValid = handleClockMove(
            io,
            code,
            room,
            movedColor,
            (timedOutColor) => {
              const winner = timedOutColor === "w" ? "black" : "white";

              room.status = "finished";
              room.result = {
                winner,
                reason: "timeout",
              };
              stopRoomClock(room);
              saveCompletedGame(room);
              emitRoomState(io, room);
            },
          );

          if (!clockValid) {
            room.chess.undo();
            return callback({
              success: false,
              message: "You ran out of time.",
            });
          }

          if (room.chess.isCheckmate()) {
            room.status = "finished";
            room.result = {
              winner: color,
              reason: "checkmate",
            };
            stopRoomClock(room);
          } else if (room.chess.isDraw()) {
            room.status = "finished";
            room.result = {
              winner: null,
              reason: room.chess.isStalemate() ? "stalemate" : "draw",
            };
            stopRoomClock(room);
          }

          if (room.status === "finished") {
            await saveCompletedGame(room);
          }

          callback({
            success: true,
            move: move.san,
          });

          emitRoomState(io, room);
        } catch (error) {
          callback({
            success: false,
            message: "Move could not be processed.",
          });
        }
      },
    );

    // RESIGN
    socket.on("resign-game", async ({ roomCode }, callback) => {
      const code = roomCode?.trim().toUpperCase();
      const room = rooms.get(code);

      if (!room || socket.data.roomCode !== code || room.status !== "playing") {
        return callback({
          success: false,
          message: "Game cannot be resigned.",
        });
      }

      const color = getPlayerColor(room, socket.userId);

      if (!color) {
        return callback({
          success: false,
          message: "You are not a player.",
        });
      }

      room.status = "finished";
      room.result = {
        winner: color === "white" ? "black" : "white",
        reason: "resignation",
      };
      stopRoomClock(room);
      await saveCompletedGame(room);
      callback({ success: true });
      emitRoomState(io, room);
    });

    // LEAVE ROOM
    socket.on("leave-room", ({ roomCode }, callback) => {
      const code = roomCode?.trim().toUpperCase();
      const room = rooms.get(code);

      if (room && socket.data.roomCode === code) {
        socket.leave(code);
        socket.data.roomCode = null;
        stopRoomClock(room);
        rooms.delete(code);
        socket.to(code).emit("opponent-disconnected", {
          message: "Your opponent left the room.",
        });
      }

      if (callback) callback({ success: true });
    });

    // DISCONNECT
    socket.on("disconnect", () => {
      const code = socket.data.roomCode;
      const room = code ? rooms.get(code) : null;

      if (room) {
        socket.to(code).emit("opponent-disconnected", {
          message: "Your opponent disconnected.",
        });

        if (room.status === "playing") {
          const disconnectedColor = getPlayerColor(room, socket.userId);

          if (disconnectedColor) {
            room.status = "finished";
            room.result = {
              winner: disconnectedColor === "white" ? "black" : "white",
              reason: "resignation",
            };
            stopRoomClock(room);
            saveCompletedGame(room);
            emitRoomState(io, room);
          }
        }
      }

      console.log("User disconnected:", socket.userId);
    });
  });
};

module.exports = registerGameSockets;
