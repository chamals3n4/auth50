import User from "../models/User.js";
import LoginLog from "../models/LoginLog.js";

export const getAllUsers = async (req, res) => {
  const users = await User.find().select("-password -refreshToken");
  res.json(users);
};

export const getUser = async (req, res) => {
  const user = await User.findById(req.params.id).select(
    "-password -refreshToken"
  );
  if (!user) return res.status(404).json({ msg: "user not found" });
  res.json(user);
};

export const deleteUser = async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ msg: "user not found" });
  res.json({ msg: "user deleted" });
};

export const promoteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ msg: "user not found" });

  user.role = user.role === "admin" ? "user" : "admin";
  await user.save();

  res.json({ msg: "role updated", role: user.role });
};

export const getLoginLogs = async (req, res) => {
  const logs = await LoginLog.find().populate("userId", "email role");
  res.json(logs);
};

export const getAuthStats = async (req, res) => {
  const totalUsers = await User.countDocuments();
  const lockedUsers = await User.countDocuments({
    lockUntil: { $gt: Date.now() },
  });

  const recentLogins = await LoginLog.countDocuments({
    time: { $gte: Date.now() - 24 * 60 * 60 * 1000 },
  });

  res.json({
    totalUsers,
    lockedUsers,
    recentLogins,
  });
};
