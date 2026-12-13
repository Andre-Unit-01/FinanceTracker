// Routes describe public authentication URLs and protected account lookup.
// They do not implement authentication rules; authService and middleware do.
import { Router } from "express";
import { register, login, me, logout } from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { rateLimit } from "express-rate-limit";

const router = Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: "RATE_LIMITED",
        message: "Too many authentication attempts. Please try again later.",
      },
    });
  },
});

router.post("/register", authRateLimit, register);
router.post("/login", authRateLimit, login);
router.post("/logout", logout);
// /me is protected: authMiddleware validates the Bearer JWT and adds req.user
// before me asks the auth service for the matching account profile.
router.get("/me", authMiddleware, me);

export default router;
