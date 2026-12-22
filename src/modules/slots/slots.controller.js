// TODO: Manage operator availability and block overlapping time ranges. Public availability belongs under doctors.
export function pending(req, res) {
  res.status(501).json({ message: "The slots module is planned for a later step." });
}
