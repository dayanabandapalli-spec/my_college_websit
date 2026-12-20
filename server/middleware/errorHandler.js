function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // PostgreSQL error handling
  if (err.code === '23505') {
    return res.status(409).json({
      message: 'A record with this unique value already exists.',
      detail: process.env.NODE_ENV === 'development' ? err.detail : undefined,
    });
  }
  if (err.code === '23503') {
    return res.status(409).json({
      message: 'Operation blocked because this record is referenced by other data.',
      detail: process.env.NODE_ENV === 'development' ? err.detail : undefined,
    });
  }
  if (err.code === '22P02' || err.code === '23514') {
    return res.status(400).json({
      message: 'Invalid data format or constraint violation.',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Uploaded file exceeds the maximum allowed size.' });
  }

  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  return res.status(status).json({
    message: status < 500 ? err.message : 'An unexpected server error occurred.',
  });
}

module.exports = errorHandler;
