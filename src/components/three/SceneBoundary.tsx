"use client";

import { Component, Suspense, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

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

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function subscribeToWebGL() {
  return () => undefined;
}

function getWebGLSnapshot() {
  return typeof window !== "undefined" && (
    typeof WebGLRenderingContext !== "undefined" ||
    typeof WebGL2RenderingContext !== "undefined"
  );
}

function getWebGLServerSnapshot() {
  return false;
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
  const webglAvailable = useSyncExternalStore(
    subscribeToWebGL,
    getWebGLSnapshot,
    getWebGLServerSnapshot,
  );

  if (!webglAvailable) return fallback;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <Suspense fallback={loadingFallback ?? fallback}>{children}</Suspense>
    </SceneErrorBoundary>
  );
}
