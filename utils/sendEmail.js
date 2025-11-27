import { mailTransporter } from "../config/mail.js";

export const sendEmail = async (to, subject, html) => {
  return mailTransporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    html,
  });
};
