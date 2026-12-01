import type { NextFunction, Request, Response } from "express";

interface CustomError extends Error {
  statusCode?: number;
  field?: string;
}
const globalErrorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server error",
     errors: [
      {
        field: err.field || "unknown",
        message: err.message,
      },
    ],
  });
};

export default globalErrorHandler;