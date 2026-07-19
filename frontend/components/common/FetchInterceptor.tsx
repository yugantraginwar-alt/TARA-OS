'use client';
import { useEffect } from 'react';

const TARA_TOKEN = process.env.NEXT_PUBLIC_TARA_TOKEN || 'tara-local-dev-token';

export default function FetchInterceptor() {
  useEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      let [resource, config] = args;
      
      if (typeof resource === 'string' && resource.includes('localhost:8000')) {
        config = config || {};
        config.headers = {
          ...config.headers,
          'X-TARA-TOKEN': TARA_TOKEN
        };
      }
      return originalFetch(resource, config);
    };
    
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
