// TODO: Accept contact tickets and validate sender details.
export function pending(req, res) {
  res.status(501).json({ message: "The support module is planned for a later step." });
}
