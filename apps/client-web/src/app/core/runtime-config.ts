declare global {
  interface Window {
    __anitaClientConfig?: {
      apiBaseUrl?: string;
    };
  }
}

export function getRuntimeConfig() {
  return {
    apiBaseUrl: window.__anitaClientConfig?.apiBaseUrl ?? 'http://localhost:3000/api',
  };
}
