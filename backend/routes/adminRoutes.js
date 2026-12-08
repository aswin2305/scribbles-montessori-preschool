import { Router } from "express";
import {
  login,
  listEnquiries,
  updateEnquiry,
  deleteEnquiry,
  exportEnquiries,
} from "../controllers/adminController.js";
import { requireAdmin } from "../middleware/auth.js";
import { loginLimiter } from "../middleware/rateLimiter.js";
import { loginRules, idRule, updateRules, handleValidation } from "../middleware/validate.js";

const router = Router();

router.post("/login", loginLimiter, loginRules, handleValidation, login);

// Everything below needs a valid login token
router.use(requireAdmin);

router.get("/enquiries", listEnquiries);
router.get("/enquiries/export", exportEnquiries);
router.patch("/enquiries/:id", idRule, updateRules, handleValidation, updateEnquiry);
router.delete("/enquiries/:id", idRule, handleValidation, deleteEnquiry);

export default router;