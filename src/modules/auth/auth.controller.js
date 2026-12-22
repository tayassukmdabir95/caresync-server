import { parseRegistration, createAccount } from "./auth.service.js";

export async function register(req, res) {
  const data = parseRegistration(req.body);
  if (data.error) return res.status(400).json({ message: data.error });
  try {
    const user = await createAccount(data);
    res.status(201).json({ user });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Email already registered." });
    throw error;
  }
}
