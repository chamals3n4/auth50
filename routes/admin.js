import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import {
  getAllUsers,
  getUser,
  deleteUser,
  promoteUser,
  getLoginLogs,
  getAuthStats,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect);
router.use(requireRole(["admin"]));

router.get("/users", getAllUsers);
router.get("/users/:id", getUser);
router.delete("/users/:id", deleteUser);
router.post("/users/:id/promote", promoteUser);

router.get("/logs", getLoginLogs);
router.get("/stats", getAuthStats);

export default router;
