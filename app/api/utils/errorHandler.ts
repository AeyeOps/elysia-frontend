/**
 * Utility function to extract error message from API response
 * @param response - The fetch Response object
 * @param defaultMessage - Default error message if extraction fails
 * @returns Promise<string> - The extracted error message
 */
export async function extractErrorMessage(
  response: Response,
  defaultMessage: string
): Promise<string> {
  let errorMessage = `${defaultMessage} (${response.status})`;
  
  try {
    const errorData = await response.json();
    // Check common error message fields
    if (errorData.detail) {
      errorMessage = errorData.detail;
    } else if (errorData.message) {
      errorMessage = errorData.message;
    } else if (errorData.error) {
      errorMessage = errorData.error;
    }
  } catch {
    // If response body is not JSON or parsing fails, use status text
    errorMessage = `${defaultMessage}: ${response.statusText}`;
  }
  
  return errorMessage;
}

/**
 * Logs error to console with consistent formatting
 * @param context - The context where error occurred (e.g., "Initializing user")
 * @param status - HTTP status code
 * @param message - Error message to log
 */
export function logApiError(
  context: string,
  status: number,
  message: string
): void {
  console.error(`${context} failed! status: ${status}, error: ${message}`);
}