import { HttpPlainApiClient } from "@/lib/api/http-client";
import type { PlainApiClient } from "@/lib/contracts";
import { MockPlainApiClient } from "@/lib/mock/mock-client";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const httpApiClient = new HttpPlainApiClient({
  baseUrl:
    configuredBaseUrl && configuredBaseUrl.length > 0
      ? configuredBaseUrl
      : "/api/v1",
});

export const mockApiClient = new MockPlainApiClient();

export const apiClient: PlainApiClient = httpApiClient;

export { HttpPlainApiClient, MockPlainApiClient };
