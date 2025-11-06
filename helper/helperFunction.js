import { errorResponse } from "./serverResponse.js";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import bcrypt, { compare } from "bcryptjs";
import crypto from "crypto";
import usermodel from "../model/usermodel.js";
import dotenv from "dotenv";
// import nodemailer from "nodemailer";

dotenv.config();
const secrectKey = crypto.randomBytes(48).toString("hex");

export function generateAccessToken(id, email, role, firstname) {
  const sessionid = createSession(id);
  const encoded_tokenPayload = {
    id,
    email,
    role,
    firstname,
  };
  const public_tokenPayload = {
    id,
    email,
    role,
    sessionid,
    firstname,
  };
  const encoded_token = jwt.sign(encoded_tokenPayload, secrectKey, {
    expiresIn: "1d",
  });
  const public_token = jwt.sign(public_tokenPayload, secrectKey, {
    expiresIn: "1d",
  });
  return { encoded_token, public_token };
}

export function validatetoken(token) {
  try {
    // console.log("tok", token);
    return jwt.verify(token, secrectKey);
  } catch (error) {
    throw error;
  }
}

export async function isAdminMiddleware(req, res, next) {
  const isAdmin = res.locals.role;
  // console.log("isAdmin", isAdmin);
  if (!isAdmin || isAdmin !== "Admin") {
    errorResponse(res, 403, "user not authorized");
    return;
  }
  next();
}

// auth middleware
/**
 *
 * @param {import("express").Request} req
 * @param {Response} res
 * @param {import("express").Nextexport function} next
 */
export function authMiddleware(req, res, next) {
  const authHeader =
    req.headers.Authorization || req.headers.authorization || req.query.token;

  if (!authHeader) {
    errorResponse(res, 401, "token not found");
    return;
  }
  const encoded_token = authHeader.split(" ")[1];

  if (!encoded_token) return res.status(401).json("Unauthorize user");

  try {
    const decoded = jwt.verify(encoded_token, secrectKey);

    if (!decoded.id || !decoded.role || !decoded.email) {
      console.log("Not authorized");
      return res.status(401).json("Unauthorize user");
    }

    res.locals["id"] = decoded.id;
    res.locals["role"] = decoded.role;
    res.locals["email"] = decoded.email;

    next();
  } catch (error) {
    console.log(error.message);
    return errorResponse(res, 401, "user not authorized");
  }
}

//hash pass
export function bcryptPassword(password) {
  return bcrypt.hashSync(password, 10);
}

//compare pass
export function comparePassword(password, hashedpassword) {
  return bcrypt.compareSync(password, hashedpassword);
}

//sessions...
let sessions = new Map();
/**
 *
 * @param {Object} data
 * @returns
 */
export function createSession(id) {
  const sessionId = uuidv4();
  sessions.set(id, sessionId);
  return sessionId;
}

export function getSessionData(id) {
  return sessions.has(id) ? sessions.get(id) : null;
}

export function deleteSession(id) {
  return sessions.has(id) ? sessions.delete(id) : false;
}

export async function Admin() {
  const adminstr = process.env.ADMIN;
  const admins = adminstr.split(",");

  for (const email of admins) {
    const exist = await usermodel.findOne({ email });
    if (!exist) {
      await usermodel.create({
        firstname: "admin",
        lastname: "admin",
        email: email,
        role: "admin",
        mobile: 12345679,
        password: bcryptPassword("CadilaSci@0832#*"),
      });
    } else {
      console.log("admin already exist");
    }
  }
}

// export async function sendEmail({ to, subject, html }) {
//   try {
//     // Create reusable transporter object using SMTP
//     const transporter = nodemailer.createTransport({
//       host: "smtp.gmail.com", // or your own SMTP host
//       port: 587,
//       secure: false, // true for port 465, false for 587
//       auth: {
//         user: process.env.EMAIL_USER, // your website email
//         pass: process.env.EMAIL_PASS, // app password or SMTP password
//       },
//     });

//     // Send mail with defined transport object
//     const info = await transporter.sendMail({
//       from: `"Cadilasci Website" <${process.env.EMAIL_USER}>`,
//       to, // receiver email (website’s email)
//       subject,
//       html,
//     });

//     console.log("Email sent: %s", info.messageId);
//     return info;
//   } catch (error) {
//     console.error("Error sending email:", error);
//     throw error;
//   }
// }
