/// <reference types="jest" />
import React from "react";
import { Text } from "react-native";
import { render, act } from "@testing-library/react-native";
import { CircularGauge } from "../src/components/ui/CircularGauge";
import { StatusPill } from "../src/components/ui/StatusPill";
import { OfflineBanner } from "../src/components/ui/OfflineBanner";
import { MetricCard } from "../src/components/ui/MetricCard";
import { useAppStore } from "../src/store/useAppStore";
import { formatINR } from "../src/utils/formatCurrency";

describe("KhetiSaathi Reusable Design System Components", () => {
  it("renders CircularGauge percentage and sublabel", async () => {
    const { getByText } = await render(<CircularGauge value={84} sublabel="Health" />);
    expect(getByText("84%")).toBeTruthy();
    expect(getByText("Health")).toBeTruthy();
  });

  it("renders StatusPill with semantic label", async () => {
    const { getByText } = await render(<StatusPill label="WDRA Accredited" tone="olive" />);
    expect(getByText("WDRA Accredited")).toBeTruthy();
  });

  it("renders MetricCard with full Indian INR formatting without K abbreviation", async () => {
    const formatted = formatINR(430000);
    const { getByText, queryByText } = await render(
      <MetricCard
        title="Net Profit Forecast"
        value={formatted}
        subtitle="Rev ₹5,00,000 - Exp ₹70,000"
        icon={<Text>₹</Text>}
      />
    );
    expect(getByText("₹4,30,000")).toBeTruthy();
    expect(queryByText("₹430K")).toBeNull();
  });

  it("shows OfflineBanner only when network is offline", async () => {
    await act(async () => {
      useAppStore.getState().setIsOnline(true);
    });
    const onlineTree = await render(<OfflineBanner />);
    expect(onlineTree.toJSON()).toBeNull();

    await act(async () => {
      useAppStore.getState().setIsOnline(false);
    });
    const offlineTree = await render(<OfflineBanner />);
    expect(offlineTree.getByText(/Offline/i)).toBeTruthy();
  });
});
