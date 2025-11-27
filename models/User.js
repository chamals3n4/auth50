import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },

  role: { type: String, default: "user" },

  verified: { type: Boolean, default: false },
  verificationCode: { type: String },

  refreshToken: { type: String },

  resetToken: { type: String },
  resetTokenExp: { type: Date },

  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },
});

userSchema.methods.isLocked = function () {
  return this.lockUntil && this.lockUntil > Date.now();
};

export default mongoose.model("User", userSchema);
