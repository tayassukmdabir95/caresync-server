// TODO: Find verified doctors with compound filters, sorting and pagination.
export function pending(req, res) {
  res.status(501).json({ message: "The doctors module is planned for a later step." });
}
