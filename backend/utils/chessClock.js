
function createClock(initialMinutes = 5, incrementSeconds = 0) {
  const initialTime = initialMinutes * 60 * 1000;

  return {
    white: initialTime,
    black: initialTime,
    increment: incrementSeconds * 1000,
    activeColor: "w",
    lastStartedAt: Date.now(),
    paused: true,
  };
}

function getClockTime(clock) {
  const result = {
    white: clock.white,
    black: clock.black,
  };

  if (!clock.paused) {
    const elapsed = Date.now() - clock.lastStartedAt;
    const key = clock.activeColor === "w" ? "white" : "black";

    result[key] = Math.max(0, result[key] - elapsed);
  }

  return result;
}

function switchClock(clock, movedColor) {
  if (clock.paused) return false;

  const elapsed = Date.now() - clock.lastStartedAt;
  const currentKey = movedColor === "w" ? "white" : "black";

  clock[currentKey] = Math.max(0, clock[currentKey] - elapsed);

  if (clock[currentKey] <= 0) {
    clock.paused = true;
    return false;
  }

  clock[currentKey] += clock.increment;
  clock.activeColor = movedColor === "w" ? "b" : "w";
  clock.lastStartedAt = Date.now();

  return true;
}

function pauseClock(clock) {
  if (clock.paused) return;

  const elapsed = Date.now() - clock.lastStartedAt;
  const key = clock.activeColor === "w" ? "white" : "black";

  clock[key] = Math.max(0, clock[key] - elapsed);
  clock.paused = true;
}

function resumeClock(clock) {
  if (!clock.paused) return;

  clock.lastStartedAt = Date.now();
  clock.paused = false;
}

module.exports = {
  createClock,
  getClockTime,
  switchClock,
  pauseClock,
  resumeClock,
};
