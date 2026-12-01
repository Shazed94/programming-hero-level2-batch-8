import type { Response } from "express";
import type { TResponse } from "../types";
const sendResponse = <T>(res: Response, data: TResponse<T>) => {
  res
    .status(data.statusCode)
    .json({
      success: data.success,
      message: data.message,
      data: data.data,
      errors: data.errors?.map(err => ({ field: err.field, message: err.message })),
    });
};

export default sendResponse;
