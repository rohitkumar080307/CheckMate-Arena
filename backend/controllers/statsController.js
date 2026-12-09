const User = require("../models/User");
const Game = require("../models/game");

// GET LOGGED-IN USER PROFILE
exports.getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "username email avatar puzzleRating gamesPlayed gamesWon gamesLost gamesDrawn createdAt",
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const winRate =
      user.gamesPlayed > 0
        ? Number(((user.gamesWon / user.gamesPlayed) * 100).toFixed(1))
        : 0;

    res.status(200).json({
      user,
      stats: {
        winRate,
        gamesPlayed: user.gamesPlayed,
        gamesWon: user.gamesWon,
        gamesLost: user.gamesLost,
        gamesDrawn: user.gamesDrawn,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch profile",
    });
  }
};

// GET LEADERBOARD
exports.getLeaderboard = async (req, res) => {
  try {
    const users = await User.find({
      gamesPlayed: { $gt: 0 },
    })
      .select(
        "username avatar puzzleRating gamesPlayed gamesWon gamesLost gamesDrawn",
      )
      .sort({
        gamesWon: -1,
        puzzleRating: -1,
      })
      .limit(50)
      .lean();

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      ...user,
      winRate:
        user.gamesPlayed > 0
          ? Number(((user.gamesWon / user.gamesPlayed) * 100).toFixed(1))
          : 0,
    }));

    res.status(200).json({
      leaderboard,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load leaderboard",
    });
  }
};

// GET MY GAME HISTORY
exports.getMyGameHistory = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));

    const filter = {
      $or: [{ white: req.user.id }, { black: req.user.id }],
    };

    const [games, total] = await Promise.all([
      Game.find(filter)
        .populate("white", "username avatar")
        .populate("black", "username avatar")
        .populate("winner", "username")
        .sort({ endedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Game.countDocuments(filter),
    ]);

    res.status(200).json({
      games,
      currentUserId: req.user.id,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load game history",
    });
  }
};
