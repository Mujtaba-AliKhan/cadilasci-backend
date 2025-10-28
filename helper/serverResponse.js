export function successResponse(res, data, message) {
  return res.status(200).json({
    status: 200,
    error: false,
    message,
    data,
  });
}

export function errorResponse(res, statusCode, message) {
  res.status(statusCode).json({
    status: statusCode,
    error: true,
    message,
  });
}
