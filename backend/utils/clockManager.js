
const {
  createClock,
  getClockTime,
  switchClock,
  pauseClock,
  resumeClock,
} = require("./chessClock");

function initializeRoomClock(room, timeControl) {
  room.clock = createClock(
    timeControl.minutes,
    timeControl.increment
  );

  room.clockStarted = false;
}

function broadcastClock(io, roomCode, room) {
  if (!room.clock) return;

  const times = getClockTime(room.clock);

  io.to(roomCode).emit("clock:update", {
    white: times.white,
    black: times.black,
    activeColor: room.clock.activeColor,
    paused: room.clock.paused,
  });
}

function startClockBroadcast(io, roomCode, room, onTimeout) {
  if (room.clockInterval) {
    clearInterval(room.clockInterval);
  }

  room.clockInterval = setInterval(() => {
    if (!room.clock || room.clock.paused) return;

    const times = getClockTime(room.clock);

    if (times.white <= 0 || times.black <= 0) {
      pauseClock(room.clock);

      const timedOutColor = times.white <= 0 ? "w" : "b";

      clearInterval(room.clockInterval);
      room.clockInterval = null;

      broadcastClock(io, roomCode, room);
      onTimeout(timedOutColor);

      return;
    }

    broadcastClock(io, roomCode, room);
  }, 250);
}

function handleClockMove(io, roomCode, room, movedColor, onTimeout) {
  if (!room.clock || !room.clockStarted) return true;

  const valid = switchClock(room.clock, movedColor);

  if (!valid) {
    if (room.clockInterval) {
      clearInterval(room.clockInterval);
      room.clockInterval = null;
    }

    broadcastClock(io, roomCode, room);
    onTimeout(movedColor);

    return false;
  }

  broadcastClock(io, roomCode, room);
  return true;
}

function stopRoomClock(room) {
  if (room.clock) pauseClock(room.clock);

  if (room.clockInterval) {
    clearInterval(room.clockInterval);
    room.clockInterval = null;
  }
}

function resumeRoomClock(io, roomCode, room, onTimeout) {
  if (!room.clock) return;

  resumeClock(room.clock);
  startClockBroadcast(
    io,
    roomCode,
    room,
    onTimeout || (() => {})
  );

  broadcastClock(io, roomCode, room);
}

module.exports = {
  initializeRoomClock,
  broadcastClock,
  startClockBroadcast,
  handleClockMove,
  stopRoomClock,
  resumeRoomClock,
};
