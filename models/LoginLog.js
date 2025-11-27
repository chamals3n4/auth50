import mongoose from "mongoose";

const loginLogSchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  ip: String,
  device: String,
  time: { type: Date, default: Date.now },
});

export default mongoose.model("LoginLog", loginLogSchema);
