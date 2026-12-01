class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public field?: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export default AppError;
