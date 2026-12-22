import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// Starter token check. Add account status and database role checks with login.
export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1] || req.cookies?.accessToken;
  if (!token) return res.status(401).json({ message: "Sign in required" });
  if (!env.jwtSecret) return res.status(503).json({ message: "Authentication is not configured" });
  try {
    const claims = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    if (!claims.sub || !claims.exp) throw new Error("Invalid claims");
    req.user = { id: claims.sub, role: claims.role };
  } catch {
    return res.status(401).json({ message: "Invalid or expired session" });
  }
  next();
}

export const allowRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) return res.status(403).json({ message: "Access denied" });
  next();
};
