import "server-only";
import nodemailer from "nodemailer";

export function mailConfigured() { return !!(process.env.SMTP_HOST && process.env.SMTP_FROM); }
export async function sendResetMail(email: string, token: string) {
  if (!mailConfigured()) return false;
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  if (!base || !/^https?:\/\//.test(base)) throw new Error("NEXT_PUBLIC_SITE_URL doit être configurée pour l'envoi d'emails.");
  const url = `${base.replace(/\/$/, "")}/mot-de-passe/reinitialiser?token=${encodeURIComponent(token)}`;
  const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === "true", ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } } : {}) });
  await transport.sendMail({ from: process.env.SMTP_FROM, to: email, subject: "Réinitialiser votre mot de passe — ZEUS DIGITAL", text: `Bonjour,\n\nVous avez demandé à réinitialiser votre mot de passe ZEUS DIGITAL. Ouvrez ce lien valable 30 minutes :\n${url}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.\n\nL'équipe ZEUS DIGITAL` });
  return true;
}
