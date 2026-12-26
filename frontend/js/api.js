const AeroInspectApi = (() => {
  const baseUrl = 'http://localhost:8080/api';

  function getToken() {
    return localStorage.getItem('aeroinspect_token') || sessionStorage.getItem('aeroinspect_token');
  }

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    try {
      const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await response.json() : null;
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('aeroinspect_token');
          sessionStorage.removeItem('aeroinspect_token');
        }
        throw new Error(data?.message || data?.detail || `Request failed (${response.status})`);
      }
      return data;
    } catch (error) {
      if (error.message === 'Failed to fetch') {
        throw new Error('The AeroInspect server is currently unavailable.');
      }
      throw error;
    }
  }

  return {
    baseUrl,
    getToken,
    setToken: (token, remember = false) => {
      localStorage.removeItem('aeroinspect_token');
      sessionStorage.removeItem('aeroinspect_token');
      (remember ? localStorage : sessionStorage).setItem('aeroinspect_token', token);
    },
    request,
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
    put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (path) => request(path, { method: 'DELETE' }),
    isAuthenticated: () => Boolean(getToken()),
    logout: () => {
      localStorage.removeItem('aeroinspect_token');
      sessionStorage.removeItem('aeroinspect_token');
    }
  };
})();
