// TODO: Book, list and cancel appointments. Prevent duplicate confirmed bookings.
export function pending(req, res) {
  res.status(501).json({ message: "The appointments module is planned for a later step." });
}
