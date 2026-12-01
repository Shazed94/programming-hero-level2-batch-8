import type { NextFunction, Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";
import type { SignupInput } from "./auth.validator";

const createdUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;
    const payload: SignupInput = { name, email, password, role };
    // Validation
    if (!name || !email || !password || !role) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "All fields are required",
      });
    }

    if (!email.includes("@")) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid email format",
      });
    }
    const result = await authService.createUserIntoDB(payload);
    if (result.rowCount === 0) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "User not found",
      });
    }

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    // duplicate email
    if (error.code === "23505") {
      return sendResponse(res, {
        statusCode: 409,
        success: false,
        message: "Email already registered",
      });
    }
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error?.message,
      //  errors?: { field: string; message: string }[];
      errors: [{ field: "unknown", message: error?.message }],
    });
  }
};

const loginUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Email and password are required",
      });
    }

    const result = await authService.loginUserIntoDB(req.body);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error: any) {
    next(error);
  }
};

export const authController = {
  createdUser,
  loginUser,
};
