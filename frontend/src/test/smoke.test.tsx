import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

describe("Vitest and shadcn setup", () => {
  it("renders a shadcn Button with jsdom polyfills loaded", () => {
    render(<Button>Reserve Seat</Button>);
    expect(screen.getByRole("button", { name: /reserve seat/i })).toBeInTheDocument();
    expect(typeof window.matchMedia).toBe("function");
    expect(typeof globalThis.ResizeObserver).toBe("function");
  });
});
