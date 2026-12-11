import axios from 'axios';

const axiosClient = axios.create({
  baseURL: 'http://localhost:8080/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Har call mein current access token lagao
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Single-flight shared promise taaki parallel 401s duplicate refresh calls na bhejein
let refreshPromise = null;

// Response Interceptor: 401 aane par token rotate karke original request retry karo
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Sirf 401 par trigger karo, aur auth endpoints ya already-retried requests par loop mat banao
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url.includes('/auth/')
    ) {
      originalRequest._retry = true;

      const storedRefreshToken = localStorage.getItem('refreshToken');
      if (!storedRefreshToken) {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.dispatchEvent(new Event('auth-logout'));
        return Promise.reject(error);
      }

      // Agar refresh call pehle se chal rahi hai, toh usi promise ka wait karo (Single-Flight)
      if (!refreshPromise) {
        refreshPromise = axios
          .post('http://localhost:8080/api/v1/auth/refresh', {
            refreshToken: storedRefreshToken,
          })
          .then((res) => {
            const { token, refreshToken } = res.data;
            localStorage.setItem('token', token);
            localStorage.setItem('refreshToken', refreshToken);
            return token;
          })
          .catch((refreshError) => {
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('username');
            window.dispatchEvent(new Event('auth-logout'));
            return Promise.reject(refreshError);
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      try {
        const newAccessToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return axiosClient(originalRequest);
      } catch (err) {
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;