import { CollectionPayload } from "@/app/types/payloads";
import { host } from "@/app/components/host";
import { Collection } from "../types/objects";
import { extractErrorMessage, logApiError } from "./utils/errorHandler";

export async function getCollections(
  user_id: string | null | undefined,
): Promise<Collection[]> {
  const startTime = performance.now();
  try {
    if (!user_id) {
      return [];
    }

    const response = await fetch(`${host}/collections/${user_id}/list`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      const errorMessage = await extractErrorMessage(
        response,
        "Get Collections error"
      );
      logApiError("Get Collections", response.status, errorMessage);
      
      // TODO: Should return error information to display to user
      return [];
    }

    const data: CollectionPayload = await response.json();
    return data.collections;
  } catch (error) {
    console.error("Get Collections error:", error);
    return [];
  } finally {
    if (process.env.NODE_ENV === "development") {
      console.log(
        `collections/list took ${(performance.now() - startTime).toFixed(2)}ms`,
      );
    }
  }
}
