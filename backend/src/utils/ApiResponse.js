export class ApiResponse {
  /**
   * @param {number} statusCode
   * @param {unknown} data
   * @param {string} [message]
   * @param {object | null} [meta]
   */
  constructor(statusCode, data = null, message = 'Success', meta = null) {
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    if (meta !== null) {
      this.meta = meta;
    }
  }
}

/**
 * Helper to send a standardized JSON response.
 */
export function sendResponse(res, statusCode, data = null, message = 'Success', meta = null) {
  return res.status(statusCode).json(new ApiResponse(statusCode, data, message, meta));
}
