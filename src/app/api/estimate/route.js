
import { NextResponse } from "next/server";

const RATE = {
  small: 4,
  medium: 8,
  large: 16,
  paas: 6,
  saas: 500,
  storage: 2,
  transfer: 5,
};

const TARGET = 0.70;
const HOURS = 720;

export async function POST(request) {
  try {
    const body = await request.json();

    const users = Number(body.users);
    const peak = Number(body.peak);
    const storage = Number(body.storage);
    const transfer = Number(body.transfer);

    if (
      !Number.isFinite(users) ||
      !Number.isFinite(peak) ||
      !Number.isFinite(storage) ||
      !Number.isFinite(transfer) ||
      users < 1 ||
      peak < 1 ||
      storage < 0 ||
      transfer < 0
    ) {
      return NextResponse.json(
        { error: "Invalid workload parameters" },
        { status: 400 }
      );
    }

    const smallCount = Math.max(
      1,
      Math.ceil(peak / (100 * TARGET))
    );

    const mediumCount = Math.max(
      1,
      Math.ceil(peak / (200 * TARGET))
    );

    const largeCount = Math.max(
      1,
      Math.ceil(peak / (400 * TARGET))
    );

    const paasCount = Math.max(
      1,
      Math.ceil(peak / (150 * TARGET))
    );

    const commonCost =
      storage * RATE.storage +
      transfer * RATE.transfer;

    const options = [
      {
        name: "IaaS Small VM",
        model: "IaaS",
        instances: smallCount,
        cost: smallCount * RATE.small * HOURS,
      },
      {
        name: "IaaS Medium VM",
        model: "IaaS",
        instances: mediumCount,
        cost: mediumCount * RATE.medium * HOURS,
      },
      {
        name: "IaaS Large VM",
        model: "IaaS",
        instances: largeCount,
        cost: largeCount * RATE.large * HOURS,
      },
      {
        name: "Reserved Large VM",
        model: "IaaS",
        instances: largeCount,
        cost: largeCount * RATE.large * HOURS * 0.60,
      },
      {
        name: "PaaS App Instance",
        model: "PaaS",
        instances: paasCount,
        cost: paasCount * RATE.paas * HOURS,
      },
      {
        name: "SaaS Subscription",
        model: "SaaS",
        instances: 1,
        cost: users * RATE.saas,
      },
      {
        name: "On-premise",
        model: "On-premise",
        instances: 1,
        cost: 240000 / 36 + 3000,
      },
    ].map((item) => ({
      ...item,
      cost: Math.round(item.cost + commonCost),
    }));

    const cheapest = [...options].sort(
      (a, b) => a.cost - b.cost
    )[0];

    // Illustrative provider comparison.
    // These multipliers are demo assumptions, NOT live provider prices.
    const baseCost = cheapest.cost;

    const providerComparison = [
      {
        name: "AWS",
        multiplier: 1.10,
        color: "#f59e0b",
      },
      {
        name: "Microsoft Azure",
        multiplier: 1.05,
        color: "#3b82f6",
      },
      {
        name: "Google Cloud",
        multiplier: 0.95,
        color: "#22c55e",
      },
    ].map((provider) => ({
      name: provider.name,
      estimatedMonthlyCost: Math.round(
        baseCost * provider.multiplier
      ),
      color: provider.color,
      currency: "INR",
      pricingType: "Illustrative demo estimate",
    }));

    const cheapestProvider = [...providerComparison].sort(
      (a, b) =>
        a.estimatedMonthlyCost - b.estimatedMonthlyCost
    )[0];

    return NextResponse.json({
      success: true,

      parameters: {
        users,
        peak,
        storage,
        transfer,
        targetUtilisation: TARGET * 100,
      },

      instances: {
        small: smallCount,
        medium: mediumCount,
        large: largeCount,
        paas: paasCount,
      },

      options,
      cheapest,

      monthlyStorageCost: storage * RATE.storage,
      monthlyTransferCost: transfer * RATE.transfer,

      providerComparison,
      cheapestProvider,

      currency: "INR",
    });
  } catch (error) {
    return NextResponse.json(
      { error: String(error) },
      { status: 400 }
    );
  }
}
