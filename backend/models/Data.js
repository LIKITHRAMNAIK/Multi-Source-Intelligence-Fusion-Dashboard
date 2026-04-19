const mongoose = require("mongoose");

const DataSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    type: {
      type: String,
      required: true,
      enum: ["OSINT", "HUMINT", "IMINT"],
    },
    description: { type: String, required: true },
    image: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Data", DataSchema);

