function getErrorMessage(error) {
  if (!error) return 'Unknown error';
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  if (error.msg) return error.msg;
  return String(error);
}

function isRetryableError(error) {
  if (!error) return false;
  const code = error.code;
  const status = error.response?.status;
  
  if (status === 429) return true;
  if (status >= 500) return true;
  if (status === 503) return true;
  
  const retryableCodes = ['ETIMEDOUT', 'ECONNRESET', 'ECONNABORTED', 'EHOSTUNREACH', 'ENETUNREACH'];
  if (retryableCodes.includes(code)) return true;
  
  return false;
}

module.exports = { getErrorMessage, isRetryableError };
