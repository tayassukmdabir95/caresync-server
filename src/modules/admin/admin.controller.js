// TODO: Verify credentials, manage roles, departments, suspensions, bookings, audit and global analytics.
export function pending(req, res) {
  res.status(501).json({ message: "The admin module is planned for a later step." });
}
