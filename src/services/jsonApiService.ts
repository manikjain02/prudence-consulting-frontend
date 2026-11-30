import {
  CreateResourceParams,
  DeleteResourceParams,
  FetchResourceParams,
  UpdateResourceParams,
} from "@/types";
import axios, { AxiosInstance } from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

class JsonApiService {
  private axiosInstance: AxiosInstance;
  private userToken: string | null = null;

  constructor() {
    // Initialize the Axios instance with the base URL and timeout
    this.axiosInstance = axios.create({
      baseURL: BASE_URL,
      allowAbsoluteUrls: false,
      // timeout: 10000,
    });

    // Request interceptor to add Authorization header if userToken is set
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = this.userToken ?? this.getTokenFromCookie();
        if (token && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    // Response interceptor to handle errors globally
    this.axiosInstance.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        // Handle 401 unauthorized errors (session expired)
        return Promise.reject(error);
      },
    );
  }

  // setting userToken after login
  setUserToken(token: string | null) {
    this.userToken = token;
  }

  /**
   * Reads the auth token from `document.cookie` on the client when in-memory `userToken` is unset
   * (for example, after a browser refresh).
   */
  private getTokenFromCookie(): string | null {
    if (typeof document === "undefined") {
      return null;
    }
    const tokenCookie = document.cookie
      .split(";")
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith("token="));
    if (!tokenCookie) {
      return null;
    }
    const rawValue = tokenCookie.slice("token=".length);
    if (!rawValue) {
      return null;
    }
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }

  /**
   * Normalizes resource and optional id into a single-leading-slash relative path
   * so leading slashes in `resource` do not form protocol-relative `//` URLs that bypass Axios `baseURL`.
   */
  private buildUrl(resource: string, id?: string | number | null): string {
    const normalizedResource = resource.replace(/^\/+|\/+$/g, "");
    const basePath = normalizedResource ? `/${normalizedResource}` : "";
    const normalizedId =
      id !== undefined && id !== null && id !== ""
        ? String(id).replace(/^\/+/, "")
        : "";
    const idSegment = normalizedId ? `/${normalizedId}` : "";
    return `${basePath}${idSegment}` || "/";
  }

  // Fetch resource with optional id, params, and signal for cancellation
  async fetchResource({ resource, id, params, signal }: FetchResourceParams) {
    try {
      const url = this.buildUrl(resource, id);
      const response = await this.axiosInstance.get(url, { params, signal });
      return response.data;
    } catch (error) {
      if (axios.isCancel(error)) {
        console.error("Request canceled:", error.message);
      } else if (axios.isAxiosError(error)) {
        console.error("Axios error fetching resource:", error.response);
      } else {
        console.error("Error fetching resource:", error);
      }
      throw error;
    }
  }

  // Create a new resource with data and optional signal for cancellation
  async createResource({ resource, data, signal }: CreateResourceParams) {
    try {
      const url = this.buildUrl(resource);
      const response = await this.axiosInstance.post(url, data, { signal });
      return response.data;
    } catch (error) {
      if (axios.isCancel(error)) {
        console.error("Request canceled:", error.message);
      } else if (axios.isAxiosError(error)) {
        console.error("Axios error creating resource:", error.response);
      } else {
        console.error("Error creating resource:", error);
      }
      throw error;
    }
  }

  // Create a new resource with file upload
  async createResourceWithFile({
    resource,
    data,
    signal,
  }: CreateResourceParams) {
    try {
      const url = this.buildUrl(resource);
      const response = await this.axiosInstance.postForm(url, data, { signal });
      return response.data;
    } catch (error) {
      if (axios.isCancel(error)) {
        console.error("Request canceled:", error.message);
      } else if (axios.isAxiosError(error)) {
        console.error("Axios error fetching resource:", error.response);
      } else {
        console.error("Error creating resource:", error);
      }
      throw error;
    }
  }

  // Replace an existing resource with optional id, data, and signal for cancellation
  async putResource({
    resource,
    id = null,
    data,
    signal,
  }: UpdateResourceParams) {
    try {
      const url = this.buildUrl(resource, id);
      const response = await this.axiosInstance.put(url, data, { signal });
      return response.data;
    } catch (error) {
      if (axios.isCancel(error)) {
        console.error("Request canceled:", error.message);
      } else if (axios.isAxiosError(error)) {
        console.error("Axios error fetching resource:", error.response);
      } else {
        console.error("Error replacing resource:", error);
      }
      throw error;
    }
  }

  // Update an existing resource with optional id, data, and signal for cancellation
  async updateResource({
    resource,
    id = null,
    data,
    signal,
  }: UpdateResourceParams) {
    try {
      const url = this.buildUrl(resource, id);
      const response = await this.axiosInstance.patch(url, data, { signal });
      return response.data;
    } catch (error) {
      if (axios.isCancel(error)) {
        console.error("Request canceled:", error.message);
      } else if (axios.isAxiosError(error)) {
        console.error("Axios error fetching resource:", error.response);
      } else {
        console.error("Error updating resource:", error);
      }
      throw error;
    }
  }

  // Delete a resource with optional id and signal for cancellation
  async deleteResource({ resource, id = null, signal }: DeleteResourceParams) {
    try {
      const url = this.buildUrl(resource, id);
      const response = await this.axiosInstance.delete(url, { signal });
      return response.data;
    } catch (error) {
      if (axios.isCancel(error)) {
        console.error("Request canceled:", error.message);
      } else if (axios.isAxiosError(error)) {
        console.error("Axios error fetching resource:", error.response);
      } else {
        console.error("Error deleting resource:", error);
      }
      throw error;
    }
  }
}

const jsonApiService = new JsonApiService();
export { jsonApiService };
