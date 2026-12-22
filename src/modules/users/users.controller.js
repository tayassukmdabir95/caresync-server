// TODO: Read or update the signed-in account and upload an avatar via ImgBB.
export function pending(req, res) {
  res.status(501).json({ message: "The users module is planned for a later step." });
}
