import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { pool } from "../config/db";
import config from "../config/env";
import type { Role } from "../types";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      //* Check if token exists (accepts "Bearer <token>" or the raw token)
      const header = req.headers.authorization;
      console.log("headerrrrrrrrrrrrrrrrrrrrrrrrrrr" , header)
     const token = req.headers.authorization?.split(" ")[1];
      console.log("token" , token)

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized Access",
        });
      }

      const decode = jwt.verify(token, config.jwt_secret) as JwtPayload;
      const user = await pool.query(`SELECT id, role FROM users WHERE id=$1`, [decode.id]);

      if (user.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "User Not Found!",
        });
      }

      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized Access",
        });
      }

      req.user = { id: user.rows[0].id, role: user.rows[0].role };

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
