import { render, screen } from "@testing-library/react";
import React from "react";
import { vi } from "vitest";
import App from "../App";

vi.mock("../services/apiService", () => ({
  apiService: {
    users: {
      getMe: () => Promise.resolve(null),
    },
  },
}));

describe("App", () => {
  it("renders without crashing", async () => {
    render(<App />);
    expect(await screen.findByText(/Business/i)).toBeInTheDocument();
  });
});
