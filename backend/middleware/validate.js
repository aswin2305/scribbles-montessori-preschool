import { body, param, validationResult } from "express-validator";

export const STATUSES = ["new", "contacted", "enrolled", "not_interested"];

export const enquiryRules = [
  body("parentName").trim().notEmpty().withMessage("Name is required").isLength({ max: 100 }),
  body("phone")
    .trim()
    .matches(/^[0-9+\s-]{10,15}$/)
    .withMessage("Enter a valid phone number"),
  body("childAge").trim().notEmpty().withMessage("Child's age is required").isLength({ max: 50 }),
  body("message").optional({ values: "falsy" }).trim().isLength({ max: 1000 }),
];

export const loginRules = [
  body("username").trim().isLength({ min: 3, max: 50 }).withMessage("Enter your username"),
  body("password").isString().isLength({ min: 1, max: 200 }).withMessage("Enter your password"),
];

export const idRule = [param("id").isUUID().withMessage("Invalid id")];

export const updateRules = [
  body("status").optional().isIn(STATUSES).withMessage("Invalid status"),
  body("notes")
    .optional()
    .isString()
    .isLength({ max: 2000 })
    .withMessage("Notes are too long (max 2000 characters)"),
];

export function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }
  next();
}