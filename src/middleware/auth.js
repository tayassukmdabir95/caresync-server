import { configured, resolveSession } from "../modules/auth/session.service.js";

export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1] || req.cookies?.accessToken;
  if (!token) return res.status(401).json({ message: "Sign in required" });
  if (!configured()) return res.status(503).json({ message: "Authentication is not configured" });
  const session = await resolveSession(token);
  if (!session) return res.status(401).json({ message: "Invalid or expired session" });
  if (session.denied) return res.status(403).json({ message: "Account access changed" });
  req.user = session.user;
  req.sessionId = session.sessionId;
  next();
}

export const allowRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) return res.status(403).json({ message: "Access denied" });
  next();
};
