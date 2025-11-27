import express from "express";
import {
  register,
  verifyEmail,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.get("/verify/:code", verifyEmail);
router.post("/login", login);
router.get("/refresh", refresh);
router.get("/logout", logout);

router.post("/forgot", forgotPassword);
router.post("/reset/:token", resetPassword);

router.get("/profile", protect, (req, res) => {
  res.json({ msg: "Profile", user: req.user });
});

export default router;
