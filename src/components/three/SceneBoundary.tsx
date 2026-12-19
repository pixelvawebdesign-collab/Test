"use client";

import { Component, Suspense, useEffect, useState } from "react";
import type { ErrorInfo, ReactNode } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
  fallback: ReactNode;
};

type ErrorBoundaryState = {
  failed: boolean;
};

class SceneErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // The accessible visual fallback is rendered instead of a broken canvas.
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function detectWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGL2RenderingContext && canvas.getContext("webgl2")
        ? true
        : canvas.getContext("webgl"),
    );
  } catch {
    return false;
  }
}

export function SceneBoundary({
  children,
  fallback,
  loadingFallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
  loadingFallback?: ReactNode;
}) {
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    setWebglAvailable(detectWebGL());
  }, []);

  if (webglAvailable !== true) return fallback;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <Suspense fallback={loadingFallback ?? fallback}>{children}</Suspense>
    </SceneErrorBoundary>
  );
}
