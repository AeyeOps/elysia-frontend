export interface ElysiaError {
  detail: string;
  status: number;
  retry?: boolean;
  fieldName?: string;
  timestamp?: string;
}

export interface ElysiaErrorResponse {
  detail: string;
}

export enum ErrorAction {
  REDIRECT_LOGIN = 'REDIRECT_LOGIN',
  REFRESH_LIST = 'REFRESH_LIST',
  SHOW_VALIDATION = 'SHOW_VALIDATION',
  RETRY_WITH_BACKOFF = 'RETRY_WITH_BACKOFF',
  SHOW_GENERIC = 'SHOW_GENERIC',
}

export interface ErrorHandlerConfig {
  showToast?: boolean;
  autoRetry?: boolean;
  maxRetries?: number;
  redirectOnAuth?: boolean;
}