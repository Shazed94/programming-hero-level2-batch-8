import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import config from "../../config/env";
import type { IUser, TLogin } from "../../types";
import AppError from "../../utils/AppError";

const createUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role } = payload;
  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
       RETURNING *`,
    [name, email, hashedPassword, role ?? null],
  );
  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (payload: TLogin) => {
  const { email, password } = payload;

  const result = await pool.query(`SELECT * FROM users WHERE email=$1`, [
    email,
  ]);

  if (!email || !password) {
    throw new AppError(400, "validation failure", "credentials");
  }
  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, "invalid email or password", "credentials");
  }
  const matchedPassword = await bcrypt.compare(password, user.password);
  if (!matchedPassword) {
    throw new AppError(401, "invalid email or password", "credentials");
  }

  delete user.password;
  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
  });

  return {
    token,
    user,
  };
};

export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
