/**
 * Wraps an async Express handler and forwards any rejected promise to next().
 * @param {Function} fn
 * @returns {Function}
 */
export function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
