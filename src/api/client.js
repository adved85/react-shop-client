import axios from "axios";
import { toast } from "react-toastify";
import { env } from "../config/env";
import { ENDPOINTS } from "./endpoints";
import { getAdminStorage, removeAdminStorage } from "../utils/adminStorage";

// 4xx: the request itself was wrong — show the API's message via toast.
const COMMON_ERROR_CODES = [400, 401, 403, 404, 409, 422, 429];
// Server failures that may be temporary — retried automatically.
const RETRY_ERROR_CODES = [500, 503];

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;
const ADMIN_AUTH_ENDPOINTS = Object.values(ENDPOINTS.adminAuth); // array

// Only retried when idempotent: resending a POST can create a second order.
const RETRYABLE_METHODS = ["get", "head", "options"];

// Request and response bodies carry passwords and tokens, so they are only
// printed by the dev server. Vite compiles import.meta.env.DEV to `false` in a
// production build, which drops these calls from the bundle entirely.
function debugLog(...args) {
    if (import.meta.env.DEV) {
        console.log(...args);
    }
}

// What an error log may safely show. Never log the axios error itself: its
// `config.data` is the raw request body — on a failed login, the password.
function describeError(error) {
    return {
        status: error.response?.status,
        method: error.config?.method?.toUpperCase(),
        url: error.config?.url,
        message: error.message,
    };
}

function getAdminToken() {
    return getAdminStorage()?.token ?? null;
}

function extractNestedResponseData(response) {
    // Laravel wraps payloads as { success, message, data }; return the inner data
    if (response.data && response.data.data) {

        return response.data.data;
    }
    return response.data;
}

export const api = axios.create({
    baseURL: env.apiUrl,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000
});

api.interceptors.request.use(
    (config) => {
        const token = getAdminToken();

        // set header
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        debugLog('Request:', {
            method: config.method.toUpperCase(),
            url: config.url,
            data: config.data || 'No data',
        });

        if (config.method.toUpperCase() === "POST" && (config?.data?.body || config?.data?.params)) {
            debugLog("Request Body Format: please pass the data directly, without wrapping it in an object.");
        }

        return config;
    },
    (error) => {
        console.error("Request Error:", describeError(error));
        return Promise.reject(error);
    }
);

api.interceptors.response.use(
    // response => response,
    response => {
        const responseData = extractNestedResponseData(response);

        debugLog('Response:', {
            status: response.status,
            data: responseData,
            time: new Date().toLocaleTimeString(),
        });

        return responseData;
        // return response;
    },
    async (error) => {
        const { response, config } = error;


        if (axios.isCancel(error)) {
            return Promise.reject(error);
        }

        if (error.code === "ECONNABORTED") {
            toast.error("Request timed out: the server took too long to respond");
            return Promise.reject(error);
        }

        if (!response) {
            toast.error("Network Error: Please, check your internet connection.");
            return Promise.reject(error); // pass error to .catch()
        }

        if (response.status === 401 && !ADMIN_AUTH_ENDPOINTS.includes(config?.url)) {
            removeAdminStorage();
            window.location.href = "/admin/login";
        }

        // Returned, not fired off: the caller receives the retry's outcome
        // instead of the original failure. A retry that fails comes back
        // through this same handler, which is what bounds it at MAX_RETRIES.
        if (shouldRetry(error)) {
            config._retryCount = (config._retryCount || 0) + 1;
            config._retryDelay = config._retryDelay || RETRY_DELAY;
            await new Promise((resolve) => setTimeout(resolve, config._retryDelay));
            config._retryDelay = config._retryDelay * 2;
            return api(config);
        }

        if (COMMON_ERROR_CODES.includes(response.status)) {
            toast.error(`Error ${response.status}: ${response.data.message}`);
        }

        console.error('Response Error:', describeError(error));
        return Promise.reject(error); // pass error to .catch()
    }

);

function shouldRetry({ response, config }) {
    return Boolean(config)
        && RETRYABLE_METHODS.includes((config.method || "get").toLowerCase())
        && RETRY_ERROR_CODES.includes(response.status)
        && (config._retryCount || 0) < MAX_RETRIES;
}