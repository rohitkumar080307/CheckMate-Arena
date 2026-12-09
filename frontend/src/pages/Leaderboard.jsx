
import { useEffect, useState } from "react";
import { Crown, Medal, Sparkles, Trophy, Users } from "lucide-react";
import { fetchLeaderboard } from "../services/statsService";
import "./Dashboard.css";

function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please login first.");
        }

        const data = await fetchLeaderboard(token);
        setPlayers(data.leaderboard);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadLeaderboard();
  }, []);

  if (loading) {
    return (
      <main className="dashboard-page dashboard-state">
        <div className="dashboard-state-card">
          <span className="state-spinner" />
          <p>Loading the leaderboard...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="dashboard-page dashboard-state">
        <div className="dashboard-state-card dashboard-state-error">
          <Trophy size={22} />
          <p>{error}</p>
        </div>
      </main>
    );
  }

  const podiumPlayers = [players[1], players[0], players[2]].filter(Boolean);

  return (
    <main className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">THE COMPETITIVE LADDER</p>
          <h1>Global leaderboard</h1>
          <p className="dashboard-subtitle">
            Every move counts. See who is leading the arena.
          </p>
        </div>
        <span className="heading-mark"><Users size={17} /> {players.length} PLAYERS</span>
      </header>

      {podiumPlayers.length > 0 && (
        <section className="leaderboard-podium" aria-label="Top ranked players">
          {podiumPlayers.map((player) => (
            <article
              className={`podium-card podium-rank-${player.rank}`}
              key={player._id}
            >
              <span className="podium-medal">
                {player.rank === 1 ? <Crown size={19} /> : <Medal size={18} />}
                <span>#{player.rank}</span>
              </span>
              <div className="podium-avatar">
                {player.username?.charAt(0).toUpperCase() || <Users size={20} />}
              </div>
              <strong className="podium-name">{player.username}</strong>
              <span className="podium-rating">{player.puzzleRating} <small>RATING</small></span>
              <span className="podium-wins"><Trophy size={13} /> {player.gamesWon} wins</span>
            </article>
          ))}
          <div className="podium-foot"><Sparkles size={14} /> TOP PERFORMERS</div>
        </section>
      )}

      <section className="leaderboard-section">
        <div className="section-heading">
          <div>
            <p className="dashboard-eyebrow">RANKINGS</p>
            <h2>All players</h2>
          </div>
          <span className="section-caption"><Trophy size={15} /> Ranked by wins</span>
        </div>
        <div className="table-wrapper">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>RANK</th>
              <th>PLAYER</th>
              <th>WINS</th>
              <th>GAMES</th>
              <th>WIN RATE</th>
              <th>PUZZLE RATING</th>
            </tr>
          </thead>

          <tbody>
            {players.map((player) => (
              <tr key={player._id}>
                <td><span className={`rank-badge ${player.rank <= 3 ? `rank-badge-top-${player.rank}` : ""}`}>#{player.rank}</span></td>
                <td>
                  <span className="leaderboard-player">
                    <span className="leaderboard-avatar">{player.username?.charAt(0).toUpperCase() || "?"}</span>
                    <strong>{player.username}</strong>
                  </span>
                </td>
                <td><strong className="leaderboard-wins">{player.gamesWon}</strong></td>
                <td>{player.gamesPlayed}</td>
                <td><span className="win-rate-pill">{player.winRate}%</span></td>
                <td><span className="rating-value">{player.puzzleRating}</span></td>
              </tr>
            ))}

            {players.length === 0 && (
              <tr>
                <td className="table-empty" colSpan="6">
                  <Trophy size={20} />
                  <span>No ranked players yet. Play a match to claim your place.</span>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </section>
    </main>
  );
}

export default Leaderboard;
