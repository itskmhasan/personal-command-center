"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#1e2531",
          border: "1px solid #2b3441",
          color: "#f5f6fa",
          fontSize: "13px",
        },
      }}
    />
  );
}
