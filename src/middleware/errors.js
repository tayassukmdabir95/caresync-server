export function notFound(req, res) {
  res.status(404).json({ message: "Route not found" });
}

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status < 600 ? error.status : 500;
  res.status(status).json({ message: status >= 500 ? "Server error" : "Invalid request" });
}
