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
const DAYS = 30;
const SCALE_UP_DELAY = 1;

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

    const osControl = body.osControl === true;
    const campusData = body.campusData === true;
    const workloadType = body.workloadType || "custom";

    const trafficCurve =
      Array.isArray(body.trafficCurve) &&
      body.trafficCurve.length === 24
        ? body.trafficCurve.map(Number)
        : Array(24).fill(50);

    if (
      trafficCurve.some(
        (value) =>
          !Number.isFinite(value) || value < 0 || value > 100
      )
    ) {
      return NextResponse.json(
        { error: "Traffic curve must contain 24 values from 0 to 100." },
        { status: 400 }
      );
    }

    // SERVICE MODEL RECOMMENDATION
    let serviceModel;
    let serviceReason;

    if (workloadType === "ready-made") {
      serviceModel = "SaaS";
      serviceReason =
        "SaaS is suitable because you want to use ready-made software.";
    } else if (osControl) {
      serviceModel = "IaaS";
      serviceReason =
        "IaaS is recommended because your application needs OS-level control.";
    } else {
      serviceModel = "PaaS";
      serviceReason =
        "PaaS reduces infrastructure management while allowing application deployment.";
    }

    // DEPLOYMENT MODEL RECOMMENDATION
    let deploymentModel;
    let deploymentReason;

    if (campusData) {
      deploymentModel = "Private Cloud";
      deploymentReason =
        "Private Cloud is recommended because data must remain on campus.";
    } else {
      deploymentModel = "Public Cloud";
      deploymentReason =
        "Public Cloud offers scalable resources when campus-only data storage is not required.";
    }

    // INSTANCE COUNTS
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

    // SEPARATE COST BREAKDOWN
    const storageCost = storage * RATE.storage;
    const transferCost = transfer * RATE.transfer;

    const computeCosts = {
      small: smallCount * RATE.small * HOURS,
      medium: mediumCount * RATE.medium * HOURS,
      large: largeCount * RATE.large * HOURS,
      reserved: largeCount * RATE.large * HOURS * 0.6,
      paas: paasCount * RATE.paas * HOURS,
      saas: users * RATE.saas,
      onPremise: Math.round(240000 / 36 + 3000),
    };

    const options = [
      {
        name: "IaaS Small VM",
        model: "IaaS",
        instances: smallCount,
        computeCost: computeCosts.small,
      },
      {
        name: "IaaS Medium VM",
        model: "IaaS",
        instances: mediumCount,
        computeCost: computeCosts.medium,
      },
      {
        name: "IaaS Large VM",
        model: "IaaS",
        instances: largeCount,
        computeCost: computeCosts.large,
      },
      {
        name: "Reserved Large VM",
        model: "IaaS",
        instances: largeCount,
        computeCost: computeCosts.reserved,
      },
      {
        name: "PaaS App Instance",
        model: "PaaS",
        instances: paasCount,
        computeCost: computeCosts.paas,
      },
      {
        name: "SaaS Subscription",
        model: "SaaS",
        instances: 1,
        computeCost: computeCosts.saas,
      },
      {
        name: "On-premise",
        model: "On-premise",
        instances: 1,
        computeCost: computeCosts.onPremise,
      },
    ].map((item) => ({
      ...item,
      storageCost,
      transferCost,
      cost: Math.round(
        item.computeCost + storageCost + transferCost
      ),
    }));

    const cheapest = [...options].sort(
      (a, b) => a.cost - b.cost
    )[0];

    // 24-HOUR ELASTICITY SIMULATION
    const fixedInstances = Math.max(
      1,
      Math.ceil(peak / (150 * TARGET))
    );

    const hourlyInstances = [];
    const hourlyDemand = [];
    let slaBreachHours = 0;
    let previousInstances = 1;

    for (let hour = 0; hour < 24; hour++) {
      const demand = Math.round(
        (peak * trafficCurve[hour]) / 100
      );

      const requiredInstances = Math.max(
        1,
        Math.ceil(demand / (150 * TARGET))
      );

      const availableBeforeScaling = previousInstances;

      if (requiredInstances > availableBeforeScaling) {
        slaBreachHours += SCALE_UP_DELAY;
      }

      hourlyDemand.push(demand);
      hourlyInstances.push(requiredInstances);
      previousInstances = requiredInstances;
    }

    const fixedDailyCompute =
      fixedInstances * RATE.paas * 24;

    const scaledDailyCompute =
      hourlyInstances.reduce((sum, count) => sum + count, 0) *
      RATE.paas;

    const fixedMonthlyCompute = fixedDailyCompute * DAYS;
    const scaledMonthlyCompute = scaledDailyCompute * DAYS;

    const moneySaved = Math.max(
      0,
      fixedMonthlyCompute - scaledMonthlyCompute
    );

    const totalProvisionedCapacity =
      fixedInstances * 150 * TARGET * 24;

    const totalRequiredCapacity = hourlyDemand.reduce(
      (sum, demand) => sum + demand,
      0
    );

    const wastePercentage =
      totalProvisionedCapacity > 0
        ? Math.max(
            0,
            ((totalProvisionedCapacity - totalRequiredCapacity) /
              totalProvisionedCapacity) *
              100
          )
        : 0;

    // PROVIDER COMPARISON: DEMO MULTIPLIERS ONLY
    const providerComparison = [
      {
        name: "AWS",
        multiplier: 1.1,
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
        cheapest.cost * provider.multiplier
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
        osControl,
        campusData,
        workloadType,
        trafficCurve,
        targetUtilisation: TARGET * 100,
      },

      recommendation: {
        serviceModel,
        serviceReason,
        deploymentModel,
        deploymentReason,
      },

      costBreakdown: {
        compute: cheapest.computeCost,
        storage: storageCost,
        transfer: transferCost,
        total: cheapest.cost,
      },

      instances: {
        small: smallCount,
        medium: mediumCount,
        large: largeCount,
        paas: paasCount,
      },

      options,
      cheapest,

      elasticity: {
        hourlyDemand,
        hourlyInstances,
        fixedInstances,
        fixedMonthlyCompute,
        scaledMonthlyCompute,
        moneySaved,
        wastePercentage: Number(wastePercentage.toFixed(2)),
        slaBreachHours,
        scaleUpDelayHours: SCALE_UP_DELAY,
      },

      monthlyStorageCost: storageCost,
      monthlyTransferCost: transferCost,

      providerComparison,
      cheapestProvider,
      currency: "INR",
    });
  } catch (error) {
    return NextResponse.json(
      { error: String(error.message || error) },
      { status: 400 }
    );
  }
}