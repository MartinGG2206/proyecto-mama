declare global {
  interface Window {
    __anitaConfig?: {
      apiBaseUrl?: string;
    };
  }
}

export function getRuntimeConfig() {
  return {
    apiBaseUrl: window.__anitaConfig?.apiBaseUrl ?? 'http://localhost:3000/api',
  };
}
