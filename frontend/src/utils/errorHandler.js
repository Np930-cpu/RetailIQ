function extractMessageFromValue(val) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    return val
      .map((item) => extractMessageFromValue(item))
      .filter(Boolean)
      .join(', ');
  }
  if (typeof val === 'object') {
    if (typeof val.message === 'string') return val.message;
    if (typeof val.error === 'string') return val.error;
    if (typeof val.detail === 'string') return val.detail;
    return Object.entries(val)
      .map(([k, v]) => {
        const nested = extractMessageFromValue(v);
        return nested ? `${k}: ${nested}` : '';
      })
      .filter(Boolean)
      .join(' | ');
  }
  return String(val);
}

export function parseApiError(error, fallbackMessage = 'An unexpected error occurred.') {
  if (!error) {
    return {
      status: null,
      message: fallbackMessage,
      fieldErrors: {},
      isNetworkError: false,
      isPermissionError: false,
      isUnauthorized: false,
      isServerError: false,
    };
  }

  if (!error.response) {
    const isTimeout = error.code === 'ECONNABORTED';
    return {
      status: null,
      message: isTimeout
        ? 'The request timed out while waiting for the server.'
        : 'Cannot connect to the RetailQ backend server. Ensure Django is running and reachable.',
      fieldErrors: {},
      isNetworkError: true,
      isPermissionError: false,
      isUnauthorized: false,
      isServerError: false,
    };
  }

  const { status, data } = error.response;
  const fieldErrors = {};

  if (status === 401) {
    return {
      status,
      message: extractMessageFromValue(data?.detail || data) || 'Authentication required. Please sign in.',
      fieldErrors,
      isNetworkError: false,
      isPermissionError: false,
      isUnauthorized: true,
      isServerError: false,
    };
  }

  if (status === 403) {
    return {
      status,
      message:
        extractMessageFromValue(data?.detail || data) ||
        'You do not have staff/admin permission to perform this action.',
      fieldErrors,
      isNetworkError: false,
      isPermissionError: true,
      isUnauthorized: false,
      isServerError: false,
    };
  }

  if (status === 404) {
    return {
      status,
      message: extractMessageFromValue(data?.detail || data) || 'The requested resource was not found.',
      fieldErrors,
      isNetworkError: false,
      isPermissionError: false,
      isUnauthorized: false,
      isServerError: false,
    };
  }

  if (status >= 500) {
    const rawStr = typeof data === 'string' ? data : '';
    const isProtectedError =
      rawStr.includes('ProtectedError') || rawStr.includes('FOREIGN KEY') || rawStr.includes('referenced');
    return {
      status,
      message: isProtectedError
        ? 'This record cannot be deleted because it is referenced by existing products, orders, or stock movements.'
        : 'Server error occurred while processing the request.',
      fieldErrors,
      isNetworkError: false,
      isPermissionError: false,
      isUnauthorized: false,
      isServerError: true,
    };
  }

  // Handle 400 / 422 DRF Validation Errors
  if (typeof data === 'string') {
    return {
      status,
      message: data || fallbackMessage,
      fieldErrors,
      isNetworkError: false,
      isPermissionError: false,
      isUnauthorized: false,
      isServerError: false,
    };
  }

  if (Array.isArray(data)) {
    return {
      status,
      message: extractMessageFromValue(data) || fallbackMessage,
      fieldErrors,
      isNetworkError: false,
      isPermissionError: false,
      isUnauthorized: false,
      isServerError: false,
    };
  }

  if (data && typeof data === 'object') {
    if (typeof data.error === 'string' && Object.keys(data).length === 1) {
      return {
        status,
        message: data.error,
        fieldErrors,
        isNetworkError: false,
        isPermissionError: false,
        isUnauthorized: false,
        isServerError: false,
      };
    }

    if (typeof data.message === 'string' && Object.keys(data).length === 1) {
      return {
        status,
        message: data.message,
        fieldErrors,
        isNetworkError: false,
        isPermissionError: false,
        isUnauthorized: false,
        isServerError: false,
      };
    }

    if (typeof data.detail === 'string' && Object.keys(data).length === 1) {
      return {
        status,
        message: data.detail,
        fieldErrors,
        isNetworkError: false,
        isPermissionError: false,
        isUnauthorized: false,
        isServerError: false,
      };
    }

    const summaryParts = [];
    for (const [key, value] of Object.entries(data)) {
      const msg = extractMessageFromValue(value);
      if (!msg) continue;
      if (key === 'non_field_errors' || key === 'detail' || key === 'error' || key === 'message') {
        summaryParts.push(msg);
      } else {
        fieldErrors[key] = msg;
        const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        summaryParts.push(`${label}: ${msg}`);
      }
    }

    return {
      status,
      message: summaryParts.join(' | ') || fallbackMessage,
      fieldErrors,
      isNetworkError: false,
      isPermissionError: false,
      isUnauthorized: false,
      isServerError: false,
    };
  }

  return {
    status,
    message: fallbackMessage,
    fieldErrors,
    isNetworkError: false,
    isPermissionError: false,
    isUnauthorized: false,
    isServerError: false,
  };
}
