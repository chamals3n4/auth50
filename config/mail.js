import nodemailer from "nodemailer";
import dotenv from "dotenv";

// https://nodemailer.com/usage/using-gmail

dotenv.config();
export const mailTransporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});
