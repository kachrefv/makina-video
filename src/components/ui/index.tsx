export * from "./button";
export * from "./badge";
export * from "./card";
export * from "./field";
export * from "./input";
export * from "./textarea";
export * from "./alert";
export * from "./makina-loader";
export * from "./separator";
export * from "./dialog";
export * from "./tooltip";

import * as React from "react";
import { Alert, AlertDescription } from "./alert";

export function ErrorNote({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <Alert variant="destructive">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

export { cn, cn as cx } from "@/lib/utils";
export { Logo } from "@/components/Logo";
