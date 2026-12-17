import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@bizlyft.com';

export async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.SMTP_USER) {
    console.warn('[email] SMTP_USER not set, skipping email to', to);
    return;
  }
  try {
    await transporter.sendMail({ from: FROM, to, subject, html });
  } catch (err) {
    console.error('[email] Failed to send:', err);
  }
}

export function ticketCreatedEmail(ticket: { ticketNo: string; subject: string; companyCode: string; createdBy: string }) {
  return `
    <div style="font-family: system-ui, sans-serif; max-width: 560px;">
      <h2 style="color: #1E3A5F;">New Support Ticket #${ticket.ticketNo}</h2>
      <p><strong>From:</strong> ${ticket.createdBy}@${ticket.companyCode}</p>
      <p><strong>Subject:</strong> ${ticket.subject}</p>
      <p style="color: #64748B; font-size: 14px;">Log in to the portal to view and respond.</p>
    </div>`;
}

export function ticketReplyEmail(ticket: { ticketNo: string; subject: string }, author: string, message: string) {
  return `
    <div style="font-family: system-ui, sans-serif; max-width: 560px;">
      <h2 style="color: #1E3A5F;">Reply on Ticket #${ticket.ticketNo}</h2>
      <p><strong>Subject:</strong> ${ticket.subject}</p>
      <p><strong>${author}</strong> replied:</p>
      <blockquote style="border-left: 3px solid #007AFF; padding-left: 12px; color: #334155;">${message}</blockquote>
    </div>`;
}

export function ticketStatusEmail(ticket: { ticketNo: string; subject: string }, newStatus: string) {
  return `
    <div style="font-family: system-ui, sans-serif; max-width: 560px;">
      <h2 style="color: #1E3A5F;">Ticket #${ticket.ticketNo} Updated</h2>
      <p><strong>Subject:</strong> ${ticket.subject}</p>
      <p>Status changed to: <strong>${newStatus}</strong></p>
    </div>`;
}
