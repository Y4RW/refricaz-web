"use strict";

const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

const gmailPassword = defineSecret("GMAIL_APP_PASSWORD");
const gmailUser = "rafa36gon@gmail.com";

function setCors(response) {
  response.set("Access-Control-Allow-Origin", "*");
  response.set("Access-Control-Allow-Headers", "Content-Type");
  response.set("Access-Control-Allow-Methods", "POST, OPTIONS");
}

exports.sendTicket = onRequest(
  {
    region: "us-central1",
    secrets: [gmailPassword],
    timeoutSeconds: 30,
    memory: "256MiB"
  },
  async (request, response) => {
    setCors(response);

    if (request.method === "OPTIONS") {
      response.status(204).send("");
      return;
    }

    if (request.method !== "POST") {
      response.status(405).json({ ok: false, error: "Metodo no permitido" });
      return;
    }

    const { to, subject, ticket, pedido } = request.body || {};
    if (!to || !ticket) {
      response.status(400).json({ ok: false, error: "Faltan datos del ticket" });
      return;
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPassword.value()
      }
    });

    const html = `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#1f2937">
        <h2 style="color:#0f4c81">Ticket de compra REFRICAZ</h2>
        <pre style="white-space:pre-wrap;background:#f8fafc;border:1px solid #e5e7eb;padding:16px;border-radius:8px">${ticket}</pre>
        <p>Gracias por tu compra. REFRICAZ dara seguimiento a tu pedido.</p>
      </div>
    `;

    await transporter.sendMail({
      from: `"REFRICAZ" <${gmailUser}>`,
      to,
      bcc: gmailUser,
      subject: subject || `Ticket de compra REFRICAZ ${pedido?.folio || ""}`.trim(),
      text: ticket,
      html
    });

    if (pedido?.folio) {
      await admin.firestore().collection("mailLogs").add({
        to,
        folio: pedido.folio,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    response.json({ ok: true });
  }
);
