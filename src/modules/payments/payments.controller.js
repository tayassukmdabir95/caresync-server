// TODO: Initiate SSLCommerz checkout and store verified transactions. Register gateway callbacks separately with server-side verification.
export function pending(req, res) {
  res.status(501).json({ message: "The payments module is planned for a later step." });
}
