import React from "react";
import ErrorScreen from "./ErrorScreen";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

const BaseComponent = React.Component as unknown as new (props: ErrorBoundaryProps) => {
  props: ErrorBoundaryProps;
  state: ErrorBoundaryState;
  setState: (state: Partial<ErrorBoundaryState>) => void;
};

export default class ErrorBoundary extends BaseComponent {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || String(error),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Kahoti-Rep ErrorBoundary caught an error:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const savedLang =
        typeof window !== "undefined" && localStorage.getItem("kahoti_rep_lang") === "en"
          ? "en"
          : "nl";

      return (
        <ErrorScreen
          variant="crash"
          lang={savedLang}
          errorDetails={this.state.errorMessage}
          onPrimary={this.handleReset}
          onSecondary={this.handleReload}
        />
      );
    }

    return this.props.children;
  }
}
