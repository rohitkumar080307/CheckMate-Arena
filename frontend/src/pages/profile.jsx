
import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Check,
  CircleDot,
  Crown,
  Puzzle,
  Swords,
  Target,
  TrendingUp,
  UserRound,
} from "lucide-react";
import { fetchMyProfile } from "../services/statsService";
import "./Dashboard.css";

function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please login first.");
        }

        const data = await fetchMyProfile(token);
        setProfile(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  if (loading) {
    return (
      <main className="dashboard-page dashboard-state">
        <div className="dashboard-state-card">
          <span className="state-spinner" />
          <p>Loading your player profile...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="dashboard-page dashboard-state">
        <div className="dashboard-state-card dashboard-state-error">
          <CircleDot size={22} />
          <p>{error}</p>
        </div>
      </main>
    );
  }

  const user = profile.user;
  const stats = profile.stats;
  const winRate = Number(stats.winRate) || 0;
  const joinedDate = new Date(user.createdAt);

  return (
    <main className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">YOUR ARENA</p>
          <h1>Player profile</h1>
          <p className="dashboard-subtitle">
            Your progress, your matches, your next best move.
          </p>
        </div>
        <span className="heading-mark"><Crown size={19} /> PLAYER CARD</span>
      </header>

      <section className="profile-header">
        <div className="profile-avatar">
          {user.username?.charAt(0).toUpperCase() || <UserRound size={38} />}
          <span className="profile-avatar-status" />
        </div>
        <div className="profile-identity">
          <span className="profile-kicker">ARENA MEMBER</span>
          <h2>{user.username}</h2>
          <p>{user.email}</p>
          <span className="profile-joined">
            <CalendarDays size={14} />
            Member since {Number.isNaN(joinedDate.getTime())
              ? "—"
              : joinedDate.toLocaleDateString(undefined, {
                  month: "long",
                  year: "numeric",
                })}
          </span>
        </div>
        <div className="profile-rating">
          <span><Puzzle size={15} /> PUZZLE RATING</span>
          <strong>{user.puzzleRating ?? 1000}</strong>
          <small><TrendingUp size={13} /> Keep climbing</small>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <p className="dashboard-eyebrow">PERFORMANCE</p>
          <h2>Player statistics</h2>
        </div>
        <span className="section-caption"><BarChart3 size={16} /> All-time stats</span>
      </div>

      <section className="stats-grid">
        <article className="stat-card stat-card-total">
          <div className="stat-card-top"><span className="stat-icon"><Swords size={19} /></span><span className="stat-label">GAMES PLAYED</span></div>
          <strong>{stats.gamesPlayed ?? 0}</strong>
          <small>Total matches in the arena</small>
        </article>

        <article className="stat-card stat-card-wins">
          <div className="stat-card-top"><span className="stat-icon"><Check size={19} /></span><span className="stat-label">VICTORIES</span></div>
          <strong>{stats.gamesWon ?? 0}</strong>
          <small>Games finished in your favor</small>
        </article>

        <article className="stat-card stat-card-losses">
          <div className="stat-card-top"><span className="stat-icon"><Target size={19} /></span><span className="stat-label">DEFEATS</span></div>
          <strong>{stats.gamesLost ?? 0}</strong>
          <small>Every match is a lesson</small>
        </article>

        <article className="stat-card stat-card-draws">
          <div className="stat-card-top"><span className="stat-icon"><CircleDot size={19} /></span><span className="stat-label">DRAWS</span></div>
          <strong>{stats.gamesDrawn ?? 0}</strong>
          <small>Hard-fought even matches</small>
        </article>

        <article className="stat-card stat-card-rate">
          <div className="stat-card-top"><span className="stat-icon"><TrendingUp size={19} /></span><span className="stat-label">WIN RATE</span></div>
          <strong>{winRate}%</strong>
          <div className="win-rate-track" role="progressbar" aria-label="Win rate" aria-valuenow={Math.min(100, Math.max(0, winRate))} aria-valuemin="0" aria-valuemax="100">
            <span style={{ width: `${Math.min(100, Math.max(0, winRate))}%` }} />
          </div>
          <small>Turn your practice into progress</small>
        </article>
      </section>
    </main>
  );
}

export default Profile;
