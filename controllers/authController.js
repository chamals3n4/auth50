import bcrypt from "bcrypt";
import User from "../models/User.js";
import LoginLog from "../models/LoginLog.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import redis from "../config/redis.js";
import { sendEmail } from "../utils/sendEmail.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateTokens.js";
import { registerSchema, loginSchema } from "../validation/authValidation.js";

export const register = async (req, res) => {
  try {
    registerSchema.parse(req.body);
    const { email, password } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ msg: "email already used" });

    const hashed = await bcrypt.hash(password, 10);

    const code = crypto.randomBytes(20).toString("hex");

    const user = await User.create({
      email,
      password: hashed,
      verificationCode: code,
    });

    const url = process.env.CLIENT_URL + "/verify/" + code;

    await sendEmail(email, "verify your email", `<a href="${url}">${url}</a>`);

    res.json({ msg: "check your email to verify the account" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const verifyEmail = async (req, res) => {
  const code = req.params.code;

  const user = await User.findOne({ verificationCode: code });
  if (!user) return res.status(400).json({ msg: "invalid code" });

  user.verified = true;
  user.verificationCode = null;
  await user.save();

  res.json({ msg: "email verified" });
};

export const login = async (req, res) => {
  try {
    loginSchema.parse(req.body);

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: "invalid credentials" });

    if (user.isLocked()) {
      return res.status(403).json({
        msg: "account locked",
        unlockAt: user.lockUntil,
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      user.loginAttempts += 1;

      if (user.loginAttempts >= 5) {
        user.lockUntil = Date.now() + 15 * 60 * 1000;
      }

      await user.save();
      return res.status(400).json({ msg: "invalid credentials" });
    }

    user.loginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const access = generateAccessToken(user);
    const refresh = generateRefreshToken(user);

    user.refreshToken = refresh;
    await user.save();

    await LoginLog.create({
      userId: user._id,
      ip: req.ip,
      device: req.headers["user-agent"],
    });

    res.cookie("jwt", refresh, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken: access });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// token refreshing controller
export const refresh = async (req, res) => {
  const cookies = req.cookies;

  if (!cookies.jwt) return res.status(401).json({ msg: "no refresh token" });

  const token = cookies.jwt;

  const user = await User.findOne({ refreshToken: token });
  if (!user) return res.status(403).json({ msg: "forbidden" });

  jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, async (err, decoded) => {
    if (err) return res.status(403).json({ msg: "forbidden" });

    const newRefresh = generateRefreshToken(user);
    const newAccess = generateAccessToken(user);

    user.refreshToken = newRefresh;
    await user.save();

    res.cookie("jwt", newRefresh, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken: newAccess });
  });
};

export const logout = async (req, res) => {
  const cookies = req.cookies;

  if (!cookies.jwt) return res.json({ msg: "logged out" });

  const refresh = cookies.jwt;
  const user = await User.findOne({ refreshToken: refresh });

  if (user) {
    user.refreshToken = null;
    await user.save();
  }

  const header = req.headers.authorization;
  if (header) {
    const accessToken = header.split(" ")[1];
    await redis.set(accessToken, "blacklisted", "EX", 900);
  }

  res.clearCookie("jwt", {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
  });

  res.json({ msg: "logged out" });
};

// forgot and reset password
export const forgotPassword = async (req, res) => {
  const email = req.body.email;

  const user = await User.findOne({ email });
  if (!user) return res.json({ msg: "if exists, mail sent" });

  const token = crypto.randomBytes(20).toString("hex");

  user.resetToken = token;
  user.resetTokenExp = Date.now() + 3600000;
  await user.save();

  const url = process.env.CLIENT_URL + "/reset/" + token;

  await sendEmail(email, "reset Password", `<a href="${url}">${url}</a>`);

  res.json({ msg: "reset link sent" });
};

export const resetPassword = async (req, res) => {
  const { token } = req.params;
  const { newPassword } = req.body;

  const user = await User.findOne({
    resetToken: token,
    resetTokenExp: { $gt: Date.now() },
  });

  if (!user) return res.status(400).json({ msg: "innvalid or expired token" });

  user.password = await bcrypt.hash(newPassword, 10);
  user.resetToken = null;
  user.resetTokenExp = null;

  await user.save();

  res.json({ msg: "password updated" });
};
