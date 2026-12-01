'use client';

import { useEffect } from 'react';

/**
 * Last-resort boundary for errors thrown in the ROOT layout itself. It replaces
 * the whole document, so it must render its own <html>/<body> and cannot rely
 * on SiteChrome or globals.css being applied. Keep it self-contained.
 * Colours: ULI charcoal #20232e, ULI green #527d08.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: 'Roboto, Arial, Helvetica, sans-serif',
          display: 'flex',
          minHeight: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '2rem',
          margin: 0,
          color: '#20232e',
          background: '#ffffff',
          borderTop: '8px solid #719d25',
        }}
      >
        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 200, margin: 0 }}>Something went wrong</h1>
          <p style={{ marginTop: '1rem', color: '#48535c', fontWeight: 300 }}>
            A critical error occurred. Please try again.
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: '2rem',
              borderRadius: 0,
              background: '#527d08',
              color: '#fff',
              fontWeight: 500,
              padding: '0.875rem 1.75rem',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
