import { ElysiaError, ElysiaErrorResponse } from '../types/errors';
import { toast } from '@/hooks/useToast';

export class ElysiaAPIClient {
  private static instance: ElysiaAPIClient;
  
  private constructor() {}
  
  static getInstance(): ElysiaAPIClient {
    if (!ElysiaAPIClient.instance) {
      ElysiaAPIClient.instance = new ElysiaAPIClient();
    }
    return ElysiaAPIClient.instance;
  }

  async parseErrorResponse(response: Response): Promise<ElysiaError> {
    try {
      const errorData: ElysiaErrorResponse = await response.json();
      return {
        detail: errorData.detail || 'An error occurred',
        status: response.status,
        retry: response.status === 503,
        timestamp: new Date().toISOString(),
      };
    } catch {
      // Fallback for non-JSON responses
      return {
        detail: response.statusText || 'An error occurred',
        status: response.status,
        retry: false,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async handleResponse(response: Response): Promise<unknown> {
    if (response.ok) {
      return await response.json();
    }

    const error = await this.parseErrorResponse(response);
    
    switch (response.status) {
      case 401:
        this.handleSessionExpired();
        break;
        
      case 404:
        this.handleNotFound(error.detail);
        break;
        
      case 400:
        this.handleValidationError(error.detail);
        break;
        
      case 422:
        this.handleMissingField(error.detail);
        break;
        
      case 503:
        await this.handleServiceUnavailable();
        break;
        
      case 500:
        this.handleServerError();
        break;
        
      default:
        console.error('Unexpected error:', error);
        throw new Error(error.detail || 'An error occurred');
    }
    
    throw error;
  }

  handleSessionExpired(): void {
    // Clear local session data
    localStorage.removeItem('userId');
    localStorage.removeItem('sessionToken');
    localStorage.removeItem('userConfig');
    
    // Show notification
    toast({
      title: "Session Expired",
      description: "Attempting to recover session...",
      variant: "warning",
    });
    
    // Emit session-expired event for SessionContext to handle
    window.dispatchEvent(new CustomEvent('session-expired', {
      detail: { status: 401, message: 'Session expired, attempting recovery' }
    }));
  }

  handleNotFound(message: string): void {
    if (message.includes('Collection')) {
      toast({
        title: "Resource Not Found",
        description: "The requested resource is not available. Please refresh.",
        variant: "warning",
      });
      // Trigger collection refresh event
      window.dispatchEvent(new CustomEvent('refresh-collections'));
    } else {
      toast({
        title: "Not Found",
        description: message,
        variant: "warning",
      });
    }
  }

  handleValidationError(message: string): void {
    toast({
      title: "Validation Error",
      description: message,
      variant: "destructive",
    });
  }

  handleMissingField(message: string): void {
    const match = message.match(/Missing required field: (.*)/);
    if (match) {
      const fieldName = match[1];
      // Dispatch event for field highlighting
      window.dispatchEvent(new CustomEvent('highlight-field', {
        detail: { fieldName }
      }));
      
      toast({
        title: "Required Field Missing",
        description: `Please fill in the ${fieldName} field`,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Missing Information",
        description: message,
        variant: "destructive",
      });
    }
  }

  async handleServiceUnavailable(): Promise<void> {
    toast({
      title: "Service Temporarily Unavailable",
      description: "Attempting to reconnect...",
      variant: "default",
    });
    
    // Implement exponential backoff
    await this.retryWithBackoff();
  }

  handleServerError(): void {
    // Log for debugging
    console.error('Server error occurred at:', new Date().toISOString());
    
    toast({
      title: "Something Went Wrong",
      description: "An unexpected error occurred. Please try again later.",
      variant: "destructive",
    });
  }

  private async retryWithBackoff(
    maxRetries: number = 3,
    initialDelay: number = 1000
  ): Promise<void> {
    let delay = initialDelay;
    
    for (let i = 0; i < maxRetries; i++) {
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Dispatch retry event
      const retryEvent = new CustomEvent('api-retry', {
        detail: { attempt: i + 1, maxRetries }
      });
      window.dispatchEvent(retryEvent);
      
      delay *= 2; // Exponential backoff
    }
    
    toast({
      title: "Service Unavailable",
      description: "Please try again later or contact support if the issue persists.",
      variant: "destructive",
    });
  }
}

// Export singleton instance
export const apiClient = ElysiaAPIClient.getInstance();