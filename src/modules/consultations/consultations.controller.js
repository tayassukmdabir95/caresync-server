// TODO: Use attendance, symptoms, progress, prescriptions and consultation notes.
export function pending(req, res) {
  res.status(501).json({ message: "The consultations module is planned for a later step." });
}
