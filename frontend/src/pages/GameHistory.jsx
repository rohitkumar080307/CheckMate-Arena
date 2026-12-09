
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock3,
  History,
  Swords,
  Trophy,
} from "lucide-react";
import { fetchGameHistory } from "../services/statsService";
import "./Dashboard.css";

function GameHistory() {
  const [games, setGames] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);

      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please login first.");
        }

        const data = await fetchGameHistory(token, page);

        setGames(data.games);
        setPagination(data.pagination);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [page]);

  if (loading) {
    return (
      <main className="dashboard-page dashboard-state">
        <div className="dashboard-state-card">
          <span className="state-spinner" />
          <p>Loading your match history...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="dashboard-page dashboard-state">
        <div className="dashboard-state-card dashboard-state-error">
          <History size={22} />
          <p>{error}</p>
        </div>
      </main>
    );
  }

  let myId;
  try {
    const token = localStorage.getItem("token");
    myId = JSON.parse(atob(token.split(".")[1])).id;
  } catch {
    myId = null;
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">YOUR MATCH ARCHIVE</p>
          <h1>Game history</h1>
          <p className="dashboard-subtitle">
            Revisit the battles, lessons, and wins that shaped your game.
          </p>
        </div>
        <span className="heading-mark"><History size={17} /> MATCH LOG</span>
      </header>

      <section className="history-list">
        {games.map((game) => {
          const isWhite = game.white?._id === myId || game.white === myId;
          const opponent = isWhite ? game.black : game.white;
          const opponentName =
            typeof opponent === "object" ? opponent?.username : "Unknown player";

          let result = "Draw";

          if (game.winner) {
            const winnerId =
              typeof game.winner === "object" ? game.winner?._id : game.winner;
            result = winnerId === myId ? "Won" : "Lost";
          }

          return (
            <article className={`history-card history-card-${result.toLowerCase()}`} key={game._id}>
              <div className="history-card-main">
                <div className="history-opponent">
                  <span className="history-opponent-avatar"><Swords size={19} /></span>
                  <div>
                    <span className="history-label">OPPONENT</span>
                    <strong>vs {opponentName || "Unknown player"}</strong>
                  </div>
                </div>
                <span className={`history-result result-${result.toLowerCase()}`}>
                  {result === "Won" ? <Trophy size={15} /> : <CircleDot size={15} />}
                  {result}
                </span>
              </div>

              <div className="history-meta">
                <span><CalendarDays size={14} /> {new Date(game.endedAt).toLocaleString()}</span>
                <span><Clock3 size={14} /> {game.moves?.length ?? 0} moves</span>
                <span className="history-reason">{game.reason || "Completed"}</span>
              </div>

              <details>
                <summary>
                  <span>Review match</span>
                  <ChevronDown size={16} />
                </summary>
                <div className="history-details">
                  <div className="history-detail-block">
                    <span>MOVE LIST</span>
                    <p>{game.moves?.join(", ") || "No moves recorded"}</p>
                  </div>
                  <div className="history-detail-block">
                    <span>ROOM CODE</span>
                    <p>{game.roomCode || "—"}</p>
                  </div>
                  {game.pgn && (
                    <div className="history-detail-block history-pgn">
                      <span>PGN</span>
                      <pre>{game.pgn}</pre>
                    </div>
                  )}
                </div>
              </details>
            </article>
          );
        })}

        {games.length === 0 && (
          <div className="history-empty">
            <span><History size={24} /></span>
            <h2>No matches in your archive</h2>
            <p>Finish your first game and it will appear here.</p>
          </div>
        )}
      </section>

      {pagination && pagination.totalPages > 1 && (
        <nav className="pagination" aria-label="Game history pages">
          <button
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            <ChevronLeft size={17} /> Previous
          </button>

          <span className="pagination-status">
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <button
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next <ChevronRight size={17} />
          </button>
        </nav>
      )}
    </main>
  );
}

export default GameHistory;
