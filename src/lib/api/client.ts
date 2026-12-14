import type { PlainApiClient } from "@/lib/contracts";
import { MockPlainApiClient } from "@/lib/mock/mock-client";

export const mockApiClient = new MockPlainApiClient();

export const apiClient: PlainApiClient = mockApiClient;
