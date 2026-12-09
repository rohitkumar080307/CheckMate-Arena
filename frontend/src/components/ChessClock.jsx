
function formatTime(milliseconds = 0) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function ChessClock({ time, active, player }) {
  return (
    <div className={`chess-clock ${active ? "active-clock" : ""}`}>
      <span className="clock-player">{player}</span>
      <strong>{formatTime(time)}</strong>
    </div>
  );
}

export default ChessClock;
