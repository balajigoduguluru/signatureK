"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  featureName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  eventId?: string;
}

export class FeatureErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    eventId: undefined,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const feature = this.props.featureName || "unknown";
    const eventId = Sentry.withScope((scope) => {
      scope.setTag("feature_boundary", feature);
      scope.setContext("react", {
        componentStack: errorInfo.componentStack ?? "",
      });
      return Sentry.captureException(error);
    });
    this.setState({ eventId });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, eventId: undefined });
  };

  public render() {
    if (this.state.hasError) {
      const name = this.props.featureName || "this feature";
      return (
        <div
          role="alert"
          className="bg-brandSurface border border-brandBorder rounded-2xl p-8 text-center my-6 shadow-lg"
        >
          <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-xl text-brandDark mb-2">
            Unable to load {name}
          </h3>
          <p className="font-sans text-brandMuted text-sm max-w-md mx-auto mb-6">
            {this.state.error?.message ||
              "An unexpected error occurred while rendering this component."}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
