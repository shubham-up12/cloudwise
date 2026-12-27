
"use client";

import { useEffect, useState } from "react";

const providers = [
  { name: "AWS", color: "#f59e0b", icon: "🟠" },
  { name: "Microsoft Azure", color: "#3b82f6", icon: "🔷" },
  { name: "Google Cloud", color: "#22c55e", icon: "🌐" },
];

const templates = {
  college: [10, 5, 5, 5, 5, 10, 20, 40, 65, 80, 90, 95, 90, 80, 75, 70, 65, 80, 95, 85, 60, 40, 25, 15],
  food: [5, 5, 5, 5, 10, 15, 25, 35, 45, 40, 50, 70, 95, 85, 55, 45, 50, 70, 95, 100, 85, 60, 30, 15],
  web: [15, 10, 10, 10, 10, 15, 25, 40, 60, 75, 85, 90, 95, 90, 85, 80, 85, 95, 100, 90, 75, 55, 35, 20],
};

const panel = {
  background: "#111c30",
  border: "1px solid #263750",
  borderRadius: 14,
  padding: 22,
  marginBottom: 22,
};

const field = {
  width: "100%",
  boxSizing: "border-box",
  padding: 12,
  background: "#080e1d",
  border: "1px solid #334155",
  borderRadius: 8,
  color: "white",
  marginTop: 8,
};

const button = {
  padding: "13px 20px",
  border: 0,
  borderRadius: 8,
  background: "#0284c7",
  color: "white",
  fontWeight: "bold",
  cursor: "pointer",
  margin: "8px 8px 8px 0",
};

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export default function Home() {
  const [users, setUsers] = useState(100);
  const [peak, setPeak] = useState(250);
  const [storage, setStorage] = useState(100);
  const [transfer, setTransfer] = useState(200);

  const [workloadType, setWorkloadType] = useState("custom");
  const [osControl, setOsControl] = useState(false);
  const [campusData, setCampusData] = useState(false);
  const [trafficCurve, setTrafficCurve] = useState(templates.web);

  const [apiResult, setApiResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const [scenarios, setScenarios] = useState([]);
  const [selectedA, setSelectedA] = useState("");
  const [selectedB, setSelectedB] = useState("");

  // Load saved scenarios from browser storage
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("cloudwise-scenarios") || "[]"
      );

      if (Array.isArray(saved)) {
        setScenarios(saved);
      }
    } catch (error) {
      console.error("Loading scenarios failed:", error);
      setScenarios([]);
    }
  }, []);

  function updateTraffic(index, value) {
    const updated = [...trafficCurve];
    updated[index] = Number(value);
    setTrafficCurve(updated);
  }

  function loadTemplate(value) {
    if (templates[value]) {
      setTrafficCurve([...templates[value]]);
    }
  }

  async function calculateCloudCost() {
    setLoading(true);
    setApiError("");
    setApiResult(null);

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          users: Number(users),
          peak: Number(peak),
          storage: Number(storage),
          transfer: Number(transfer),
          workloadType,
          osControl,
          campusData,
          trafficCurve,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Calculation failed");
      }

      setApiResult(data);
    } catch (error) {
      setApiError(error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  // Save scenario
  function saveScenario() {
    if (!apiResult) {
      alert("Please calculate cloud cost first!");
      return;
    }

    try {
      const existing = JSON.parse(
        localStorage.getItem("cloudwise-scenarios") || "[]"
      );

      const scenario = {
        id: Date.now().toString(),
        name: `${workloadType} - ${new Date().toLocaleString("en-IN")}`,
        date: new Date().toLocaleString("en-IN"),
        parameters: apiResult.parameters,
        recommendation: apiResult.recommendation,
        cheapest: apiResult.cheapest,
        costBreakdown: apiResult.costBreakdown,
        elasticity: apiResult.elasticity,
      };

      const updated = [scenario, ...existing];

      localStorage.setItem(
        "cloudwise-scenarios",
        JSON.stringify(updated)
      );

      setScenarios(updated);
      alert("Scenario saved successfully!");
    } catch (error) {
      console.error("Save error:", error);
      alert("Scenario save nahi hua. Browser storage check karo.");
    }
  }

  // Delete scenario
  function deleteScenario(id) {
    try {
      const existing = JSON.parse(
        localStorage.getItem("cloudwise-scenarios") || "[]"
      );

      const updated = existing.filter(
        (item) => item.id !== id
      );

      localStorage.setItem(
        "cloudwise-scenarios",
        JSON.stringify(updated)
      );

      setScenarios(updated);
      alert("Scenario deleted!");
    } catch (error) {
      console.error("Delete error:", error);
      alert("Scenario delete nahi hua.");
    }
  }

  const scenarioA = scenarios.find(
    (item) => item.id === selectedA
  );

  const scenarioB = scenarios.find(
    (item) => item.id === selectedB
  );

  function downloadPDFReport() {
    if (!apiResult) return;

    const report = window.open("", "_blank");

    if (!report) {
      setApiError("Please allow pop-ups to print the report.");
      return;
    }

    const safe = (value) =>
      String(value ?? "N/A").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c]);

    report.document.write(`
      <html>
      <head>
        <title>CloudWise Report</title>
        <style>
          body { font-family: Arial; padding: 30px; color: #172033; }
          h1 { color: #0284c7; }
          pre { white-space: pre-wrap; overflow-wrap: anywhere; }
        </style>
      </head>
      <body>
        <h1>CloudWise Cost Report</h1>
        <p>Generated: ${safe(new Date().toLocaleString("en-IN"))}</p>
        <h2>Workload</h2>
        <pre>${safe(JSON.stringify(apiResult.parameters, null, 2))}</pre>
        <h2>Recommendation</h2>
        <pre>${safe(JSON.stringify(apiResult.recommendation, null, 2))}</pre>
        <h2>Cost Breakdown</h2>
        <pre>${safe(JSON.stringify(apiResult.costBreakdown, null, 2))}</pre>
        <h2>Elasticity Simulation</h2>
        <pre>${safe(JSON.stringify(apiResult.elasticity, null, 2))}</pre>
        <h2>Available Options</h2>
        <pre>${safe(JSON.stringify(apiResult.options, null, 2))}</pre>
        <p>Provider comparisons are illustrative demo estimates, not live cloud prices.</p>
        <p>CloudWise - ABES Cloud Hackathon 2026</p>
      </body>
      </html>
    `);

    report.document.close();
    report.focus();
    setTimeout(() => report.print(), 500);
  }

  const comparison = apiResult?.providerComparison || [];

  const maxCost = Math.max(
    1,
    ...comparison.map(
      (item) => Number(item.estimatedMonthlyCost) || 0
    )
  );

  return (
    <main style={{
      minHeight: "100vh",
      background: "#080e1d",
      color: "#f8fafc",
      fontFamily: "Arial, sans-serif",
      padding: "0 6%",
    }}>

      <nav style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        padding: "22px 0",
        borderBottom: "1px solid #263750",
      }}>
        <h2 style={{ margin: 0, fontSize: 27 }}>☁ CloudWise</h2>
        <span style={{ color: "#94a3b8", fontSize: 11, letterSpacing: 2 }}>
          CLOUD INTELLIGENCE PLATFORM
        </span>
      </nav>

      <header style={{
        textAlign: "center",
        maxWidth: 850,
        margin: "auto",
        padding: "75px 10px",
      }}>
        <p style={{ color: "#38bdf8", letterSpacing: 2 }}>
          ✦ SMART CLOUD COST ADVISOR
        </p>
        <h1 style={{ fontSize: "clamp(34px, 6vw, 58px)" }}>
          Make Smarter <span style={{ color: "#38bdf8" }}>Cloud Decisions.</span>
        </h1>
        <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 17 }}>
          Analyze workload, simulate traffic, estimate cloud costs,
          compare providers and make smarter infrastructure decisions.
        </p>
        <p style={{ color: "#38bdf8" }}>
          03 Cloud Providers · 24-Hour Simulation · Smart Recommendations
        </p>
      </header>

      <section style={panel}>
        <h2>☁ Compare Cloud Providers</h2>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
          gap: 15,
        }}>
          {providers.map((p) => (
            <article key={p.name} style={{
              background: "#17243a",
              borderRadius: 12,
              padding: 20,
              border: "1px solid #263750",
            }}>
              <h2 style={{ color: p.color }}>{p.icon} {p.name}</h2>
              <p style={{ color: "#cbd5e1", lineHeight: 1.6 }}>
                {p.name === "AWS"
                  ? "Wide service selection, scalable infrastructure and a large ecosystem."
                  : p.name === "Microsoft Azure"
                  ? "Microsoft integration, hybrid cloud options and enterprise tooling."
                  : "Data analytics, AI and machine learning services and container ecosystem."}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section style={panel}>
        <h2>⚙ Configure Your Workload</h2>
        <p style={{ color: "#94a3b8" }}>
          Enter your application requirements.
        </p>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))",
          gap: 18,
        }}>
          {[
            ["Number of Users", users, setUsers, 1],
            ["Peak Requests / Second", peak, setPeak, 1],
            ["Storage (GB)", storage, setStorage, 0],
            ["Data Transfer (GB)", transfer, setTransfer, 0],
          ].map(([label, value, setter, min]) => (
            <label key={label} style={{ color: "#cbd5e1" }}>
              {label}
              <input
                type="number"
                min={min}
                value={value}
                onChange={(e) => setter(e.target.value)}
                style={field}
              />
            </label>
          ))}
        </div>

        <h3 style={{ marginTop: 25 }}>Application Type</h3>
        <select
          value={workloadType}
          onChange={(e) => setWorkloadType(e.target.value)}
          style={field}
        >
          <option value="custom">Custom Application</option>
          <option value="ready-made">Ready-made Software</option>
          <option value="web">Web Application</option>
          <option value="college">College ERP</option>
          <option value="food">Food Delivery</option>
        </select>

        <label style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          marginTop: 22,
          color: "#cbd5e1",
        }}>
          <input
            type="checkbox"
            checked={osControl}
            onChange={(e) => setOsControl(e.target.checked)}
          />
          Application requires OS-level control
        </label>

        <label style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          marginTop: 16,
          color: "#cbd5e1",
        }}>
          <input
            type="checkbox"
            checked={campusData}
            onChange={(e) => setCampusData(e.target.checked)}
          />
          Data must stay on campus
        </label>
      </section>

      <section style={panel}>
        <h2>📈 24-Hour Traffic Curve</h2>
        <p style={{ color: "#94a3b8" }}>
          Values represent percentage of peak demand.
        </p>

        <select
          style={field}
          defaultValue="web"
          onChange={(e) => loadTemplate(e.target.value)}
        >
          <option value="web">Web Application Template</option>
          <option value="college">College ERP Template</option>
          <option value="food">Food Delivery Template</option>
        </select>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(90px,1fr))",
          gap: 12,
          marginTop: 20,
        }}>
          {trafficCurve.map((value, index) => (
            <label key={index} style={{ color: "#cbd5e1", fontSize: 12 }}>
              Hour {index}:00
              <input
                type="number"
                min="0"
                max="100"
                value={value}
                onChange={(e) => updateTraffic(index, e.target.value)}
                style={{ ...field, padding: 8 }}
              />
            </label>
          ))}
        </div>
      </section>

      <button
        style={{ ...button, width: "100%", padding: 17, fontSize: 16 }}
        disabled={loading}
        onClick={calculateCloudCost}
      >
        {loading ? "Calculating..." : "✦ Calculate Cloud Cost →"}
      </button>

      {apiError && (
        <p style={{
          background: "#451a1a",
          color: "#fca5a5",
          padding: 15,
          borderRadius: 8,
        }}>
          ⚠ {apiError}
        </p>
      )}

      {apiResult && (
        <>
          <section style={{ ...panel, marginTop: 30 }}>
            <h2>✓ Your Cloud Cost Results</h2>

            <button style={button} onClick={downloadPDFReport}>
              📄 Download PDF Report
            </button>

            <button
              style={{ ...button, background: "#16a34a" }}
              onClick={saveScenario}
            >
              💾 Save Scenario
            </button>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
              gap: 12,
              marginTop: 20,
            }}>
              {[
                ["Users", apiResult.parameters.users],
                ["Peak RPS", apiResult.parameters.peak],
                ["Storage GB", apiResult.parameters.storage],
                ["Transfer GB", apiResult.parameters.transfer],
              ].map(([label, value]) => (
                <div key={label} style={{
                  background: "#17243a",
                  padding: 15,
                  borderRadius: 10,
                }}>
                  <p style={{ color: "#94a3b8" }}>{label}</p>
                  <h2>{value}</h2>
                </div>
              ))}
            </div>
          </section>

          <section style={panel}>
            <h2>🧠 Smart Cloud Recommendation</h2>
            <div style={{ background: "#123047", padding: 18, borderRadius: 10 }}>
              <h3 style={{ color: "#38bdf8" }}>
                {apiResult.recommendation?.serviceModel}
              </h3>
              <p>{apiResult.recommendation?.serviceReason}</p>
              <h3 style={{ color: "#38bdf8" }}>
                {apiResult.recommendation?.deploymentModel}
              </h3>
              <p>{apiResult.recommendation?.deploymentReason}</p>
            </div>
            <h3>Cheapest Calculated Option</h3>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#bae6fd" }}>
              {JSON.stringify(apiResult.cheapest, null, 2)}
            </pre>
          </section>

          <section style={panel}>
            <h2>💰 Monthly Cost Breakdown</h2>
            {[
              ["Compute", apiResult.costBreakdown?.compute],
              ["Storage", apiResult.costBreakdown?.storage],
              ["Data Transfer", apiResult.costBreakdown?.transfer],
              ["Total Monthly Cost", apiResult.costBreakdown?.total],
            ].map(([label, value]) => (
              <div key={label} style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                padding: 14,
                borderBottom: "1px solid #263750",
              }}>
                <span>{label}</span>
                <strong>{money(value)}</strong>
              </div>
            ))}
          </section>

          <section style={panel}>
            <h2>⚡ Auto-Scaling Simulation</h2>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
              gap: 15,
            }}>
              {[
                ["Fixed Instances", apiResult.elasticity?.fixedInstances],
                ["Money Saved / Month", money(apiResult.elasticity?.moneySaved)],
                ["Over-provisioning Waste", `${apiResult.elasticity?.wastePercentage}%`],
                ["SLA Breach Hours (simplified)", apiResult.elasticity?.slaBreachHours],
                ["Fixed Compute Cost", money(apiResult.elasticity?.fixedMonthlyCompute)],
                ["Scaled Compute Cost", money(apiResult.elasticity?.scaledMonthlyCompute)],
              ].map(([label, value]) => (
                <div key={label} style={{
                  background: "#17243a",
                  padding: 16,
                  borderRadius: 10,
                }}>
                  <p style={{ color: "#94a3b8" }}>{label}</p>
                  <h3 style={{ color: "#38bdf8" }}>{value ?? "N/A"}</h3>
                </div>
              ))}
            </div>

            <h3>Hourly Required Instances</h3>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(55px,1fr))",
              gap: 7,
            }}>
              {(apiResult.elasticity?.hourlyInstances || []).map((count, i) => (
                <div key={i} style={{
                  background: "#17243a",
                  padding: 9,
                  borderRadius: 7,
                  textAlign: "center",
                }}>
                  <small>{i}:00</small>
                  <strong style={{ display: "block", color: "#38bdf8" }}>
                    {count}
                  </strong>
                </div>
              ))}
            </div>

            <p style={{ color: "#94a3b8", fontSize: 12 }}>
              Simulation uses a simplified one-hour scale-up delay assumption,
              not a production-grade SLA guarantee.
            </p>
          </section>

          <section style={panel}>
            <h2>☁ AWS vs Azure vs Google Cloud</h2>
            {comparison.map((provider) => (
              <div key={provider.name} style={{ marginBottom: 20 }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                }}>
                  <strong>{provider.name}</strong>
                  <strong>{money(provider.estimatedMonthlyCost)}</strong>
                </div>
                <div style={{
                  background: "#263750",
                  height: 13,
                  borderRadius: 20,
                  marginTop: 9,
                  overflow: "hidden",
                }}>
                  <div style={{
                    width: `${(provider.estimatedMonthlyCost / maxCost) * 100}%`,
                    height: "100%",
                    background: provider.color,
                  }} />
                </div>
              </div>
            ))}
            <p style={{ color: "#94a3b8", fontSize: 12 }}>
              Provider prices are illustrative demo estimates using fixed
              multipliers, not live cloud quotations.
            </p>
          </section>

          <section style={panel}>
            <h2>📋 All Cloud Service Options</h2>
            {(apiResult.options || []).map((option) => (
              <div key={option.name} style={{
                padding: 14,
                marginBottom: 10,
                background: "#17243a",
                borderRadius: 9,
              }}>
                <strong>{option.name}</strong>
                <p style={{ color: "#94a3b8" }}>
                  {option.model} · {option.instances} instance(s)
                </p>
                <strong style={{ color: "#38bdf8" }}>
                  {money(option.cost)} / month
                </strong>
              </div>
            ))}
          </section>
        </>
      )}

      <section style={panel}>
        <h2>💾 Saved Scenarios ({scenarios.length})</h2>
        <p style={{ color: "#94a3b8" }}>
          Scenarios are stored in this browser on this device.
        </p>

        {scenarios.length === 0 && (
          <p>No saved scenarios yet. Calculate a workload and click Save Scenario.</p>
        )}

        {scenarios.map((scenario) => (
          <div key={scenario.id} style={{
            background: "#17243a",
            padding: 15,
            borderRadius: 10,
            marginBottom: 12,
          }}>
            <strong>{scenario.name}</strong>
            <p style={{ color: "#94a3b8" }}>
              {scenario.date} · {money(scenario.cheapest?.cost)}
            </p>
            <p>
              {scenario.recommendation?.serviceModel} ·{" "}
              {scenario.recommendation?.deploymentModel}
            </p>
            <button
              style={{ ...button, background: "#991b1b" }}
              onClick={() => deleteScenario(scenario.id)}
            >
              Delete Scenario
            </button>
          </div>
        ))}
      </section>

      <section style={panel}>
        <h2>⚖ Compare Two Saved Scenarios</h2>

        <label>
          First Scenario
          <select
            value={selectedA}
            onChange={(e) => setSelectedA(e.target.value)}
            style={field}
          >
            <option value="">Select first scenario</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>

        <label style={{ display: "block", marginTop: 18 }}>
          Second Scenario
          <select
            value={selectedB}
            onChange={(e) => setSelectedB(e.target.value)}
            style={field}
          >
            <option value="">Select second scenario</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>

        {scenarioA && scenarioB && (
          <div style={{ overflowX: "auto", marginTop: 20 }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
            }}>
              <thead>
                <tr>
                  <th style={{ padding: 10 }}>Parameter</th>
                  <th style={{ padding: 10 }}>Scenario 1</th>
                  <th style={{ padding: 10 }}>Scenario 2</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Users", scenarioA.parameters.users, scenarioB.parameters.users],
                  ["Peak RPS", scenarioA.parameters.peak, scenarioB.parameters.peak],
                  ["Storage GB", scenarioA.parameters.storage, scenarioB.parameters.storage],
                  ["Transfer GB", scenarioA.parameters.transfer, scenarioB.parameters.transfer],
                  ["Service Model", scenarioA.recommendation.serviceModel, scenarioB.recommendation.serviceModel],
                  ["Deployment", scenarioA.recommendation.deploymentModel, scenarioB.recommendation.deploymentModel],
                  ["Monthly Cost", money(scenarioA.cheapest.cost), money(scenarioB.cheapest.cost)],
                  ["Money Saved", money(scenarioA.elasticity?.moneySaved), money(scenarioB.elasticity?.moneySaved)],
                ].map(([label, a, b]) => (
                  <tr key={label}>
                    <td style={{ padding: 10, borderTop: "1px solid #334155" }}>{label}</td>
                    <td style={{ padding: 10, borderTop: "1px solid #334155" }}>{a}</td>
                    <td style={{ padding: 10, borderTop: "1px solid #334155" }}>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={panel}>
        <h2>📖 How We Decide</h2>
        <h3>Service Model Rules</h3>
        <ul style={{ color: "#cbd5e1", lineHeight: 2 }}>
          <li>Ready-made software → SaaS.</li>
          <li>OS-level control required → IaaS.</li>
          <li>Otherwise → PaaS.</li>
        </ul>
        <h3>Deployment Model Rules</h3>
        <ul style={{ color: "#cbd5e1", lineHeight: 2 }}>
          <li>Data must stay on campus → Private Cloud.</li>
          <li>Otherwise → Public Cloud.</li>
        </ul>
        <p style={{ color: "#94a3b8" }}>
          These are simplified educational recommendation rules.
          Actual decisions also depend on security, compliance and performance.
        </p>
      </section>

      <footer style={{
        textAlign: "center",
        padding: "40px 10px",
        borderTop: "1px solid #263750",
        color: "#94a3b8",
        lineHeight: 1.8,
      }}>
        <h2>☁ CloudWise</h2>
        <p>Making cloud decisions simpler, smarter and clearer.</p>
        <p>Built for ABES Cloud Hackathon 2026</p>
        <small>© 2026 CloudWise</small>
      </footer>

    </main>
  );
}
