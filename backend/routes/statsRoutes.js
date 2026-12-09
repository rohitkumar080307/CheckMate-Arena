const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  getMyProfile,
  getLeaderboard,
  getMyGameHistory,
} = require("../controllers/statsController");

router.get("/profile", protect, getMyProfile);

router.get("/leaderboard", protect, getLeaderboard);

router.get("/history", protect, getMyGameHistory);

module.exports = router;