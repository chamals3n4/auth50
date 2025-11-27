import jwt from "jsonwebtoken";
import redis from "../config/redis.js";

export const protect = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ msg: "no token" });

  const token = header.split(" ")[1];

  // checking is the token blacklisted on redis
  // see - export const logout = async (req, res) => {
  const blacklisted = await redis.get(token);
  if (blacklisted) return res.status(403).json({ msg: "token invalidated" });

  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ msg: "invalida token" });
    req.user = decoded;
    next();
  });
};
