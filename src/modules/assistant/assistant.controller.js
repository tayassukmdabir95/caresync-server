// TODO: Offer patient triage, department guidance and specialist suggestions with safety disclaimers.
export function pending(req, res) {
  res.status(501).json({ message: "The assistant module is planned for a later step." });
}
