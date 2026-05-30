import nodemailer from "nodemailer";

const TO_EMAIL = process.env.TO_EMAIL || "faoliveira.pt.2026@gmail.com";
const FROM_EMAIL = process.env.SMTP_USER || TO_EMAIL;

function createTransporter() {
  const pass = process.env.SMTP_PASS;

  if (!pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: FROM_EMAIL, pass },
  });
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { name, phone, email, subject, message } = req.body || {};

  if (!name || !email) {
    return res.status(400).json({ error: "Nome e email são obrigatórios." });
  }

  const transporter = createTransporter();

  if (!transporter) {
    return res.status(500).json({ error: "SMTP não configurado." });
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #b8860b;">Novo contacto do site</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: 600;">Nome</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${safeName}</td></tr>
        <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: 600;">Email</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${safeEmail}</td></tr>
        ${phone ? `<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: 600;">Telefone</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${safePhone}</td></tr>` : ""}
        ${subject ? `<tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: 600;">Assunto</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${safeSubject}</td></tr>` : ""}
      </table>
      ${message ? `<h3 style="color: #333; margin-top: 20px;">Mensagem</h3><p style="color: #555; line-height: 1.6;">${safeMessage}</p>` : ""}
    </div>
  `;

  try {
    await transporter.sendMail({
      from: FROM_EMAIL,
      to: TO_EMAIL,
      subject: `Contacto site: ${safeName} - ${safeSubject || "Sem assunto"}`,
      html,
    });

    return res.json({ success: true });
  } catch (error) {
    console.error("Erro ao enviar email:", error);
    return res.status(500).json({ error: "Erro ao enviar email." });
  }
}
