/**
 * Custom operational error with explicit HTTP status code.
 */
export class AppError extends Error {
    constructor(message, statusCode = 400, details = null) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.details = details;
    }
}

/**
 * Wraps an async Express handler so thrown errors pass directly to errorHandler.
 */
export const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Standardized success JSON response helper.
 */
export const sendSuccess = (res, statusCode, message, data = null, meta = null) => {
    const payload = {
        success: true,
        message
    };
    if (data !== null) payload.data = data;
    if (meta !== null) payload.meta = meta;
    return res.status(statusCode).json(payload);
};

/**
 * Parses positive integer pagination parameters with sensible bounds.
 */
export const parsePagination = (query, defaultLimit = 10, maxLimit = 100) => {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit;
    const limit = Math.min(maxLimit, Math.max(1, rawLimit));
    const offset = (page - 1) * limit;
    return { page, limit, offset };
};
