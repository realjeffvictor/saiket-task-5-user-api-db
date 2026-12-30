const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, req, res, next) => {
  if (err && err.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "A user with this email already exists.",
    });
  }

  if (err && err.code === "22P02") {
    return res.status(400).json({
      success: false,
      message: "Invalid input syntax.",
    });
  }

  const statusCode =
    err.statusCode || (err.type === "entity.parse.failed" ? 400 : 500);

  if (process.env.NODE_ENV !== "production") {
    console.error(`[ERROR] ${statusCode} ${req.method} ${req.originalUrl}:`, err.message);
  } else {
    console.error(`[ERROR] ${statusCode} ${req.method} ${req.originalUrl}`);
  }

  const message =
    err.type === "entity.parse.failed"
      ? "Invalid JSON payload."
      : err.type === "entity.too.large"
      ? "Request payload exceeds the 10kb limit."
      : statusCode === 500
      ? "Internal server error."
      : err.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
