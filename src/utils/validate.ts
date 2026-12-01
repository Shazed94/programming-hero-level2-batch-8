import type { z } from "zod";
import AppError from "./AppError";

//* Accepts the raw route param (string | string[] | undefined in Express types)
const parseId = (id: unknown): number => {
  const parsedId = Number(id);

  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new AppError(400, "Invalid ID");
  }

  return parsedId;
};

const validate = <T extends z.ZodType>(schema: T, data: unknown): z.output<T> => {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw new AppError(400, result.error.issues[0]!.message);
  }

  return result.data;
};


export { parseId, validate };

