// TODO: Aggregate operator revenue, monthly volume and ratings at GET /api/analytics/operator.
export function pending(req, res) {
  res.status(501).json({ message: "The analytics module is planned for a later step." });
}
