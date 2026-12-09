
const mongoose = require("mongoose");

const gameSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
    },

    white: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    black: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    result: {
      type: String,
      enum: ["white", "black", "draw"],
      required: true,
    },

    reason: {
      type: String,
      enum: ["checkmate", "stalemate", "draw", "resignation", "timeout"],
      required: true,
    },

    pgn: {
      type: String,
      default: "",
    },

    moves: {
      type: [String],
      default: [],
    },

    finalFen: {
      type: String,
      required: true,
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    endedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

gameSchema.index({ white: 1, endedAt: -1 });
gameSchema.index({ black: 1, endedAt: -1 });

module.exports = mongoose.model("Game", gameSchema);
