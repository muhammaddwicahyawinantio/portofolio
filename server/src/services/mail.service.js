import nodemailer from 'nodemailer';
import { DateTime } from 'luxon';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { buildBookingIcs } from '../utils/icsBuilder.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    ...(env.SMTP_USER && env.SMTP_PASS
      ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }
      : {}),
  });
  return transporter;
}

function formatWitaLabel(date) {
  return DateTime.fromJSDate(new Date(date), { zone: 'Asia/Makassar' }).toFormat(
    'ccc, dd LLL yyyy · HH:mm'
  );
}

async function safeSendMail(mailOptions) {
  if (env.NODE_ENV === 'test') {
    return { skipped: true };
  }
  try {
    const info = await getTransporter().sendMail({
      from: env.MAIL_FROM,
      ...mailOptions,
    });
    logger.info({ messageId: info.messageId, to: mailOptions.to }, 'Email sent');
    return info;
  } catch (err) {
    logger.warn({ err: err.message, to: mailOptions.to }, 'Email delivery failed (non-blocking)');
    return { failed: true };
  }
}

export async function sendBookingRequestedEmail(booking) {
  const icsContent = buildBookingIcs(booking);
  const slotWita = formatWitaLabel(booking.start);

  return safeSendMail({
    to: booking.email,
    subject: `Booking received — ${slotWita} WITA`,
    text: [
      `Hi ${booking.name},`,
      '',
      `Your 30-minute meeting request with M. Dwi Cahya Winantio has been received.`,
      `Time: ${slotWita} WITA (Asia/Makassar)`,
      `Topic: ${booking.topic}`,
      `Status: Pending approval`,
      '',
      'A calendar invite (.ics) is attached. You will receive an updated email once approved.',
    ].join('\n'),
    attachments: [
      {
        filename: 'meeting-invite.ics',
        content: icsContent,
        contentType: 'text/calendar; charset=utf-8; method=REQUEST',
      },
    ],
  });
}

export async function sendBookingStatusEmail(booking) {
  const slotWita = formatWitaLabel(booking.start);
  const isApproved = booking.status === 'approved';
  const attachments = isApproved
    ? [
        {
          filename: 'meeting-invite.ics',
          content: buildBookingIcs(booking),
          contentType: 'text/calendar; charset=utf-8; method=REQUEST',
        },
      ]
    : [];

  return safeSendMail({
    to: booking.email,
    subject: isApproved
      ? `Meeting confirmed — ${slotWita} WITA`
      : `Booking update (${booking.status}) — ${slotWita} WITA`,
    text: [
      `Hi ${booking.name},`,
      '',
      isApproved
        ? `Your 30-minute meeting with M. Dwi Cahya Winantio is confirmed.`
        : `Your meeting request for ${slotWita} WITA has been marked as ${booking.status}.`,
      `Time: ${slotWita} WITA`,
      booking.meetingUrl ? `Meeting link: ${booking.meetingUrl}` : null,
      booking.adminNote ? `Note: ${booking.adminNote}` : null,
    ]
      .filter(Boolean)
      .join('\n'),
    attachments,
  });
}
