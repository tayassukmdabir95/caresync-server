// TODO: Collect feedback from patients with completed appointments.
export function pending(req, res) {
  res.status(501).json({ message: "The reviews module is planned for a later step." });
}
