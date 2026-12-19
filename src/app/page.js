
"use client";

import { useState } from "react";

const providers = [
  {
    name: "Amazon Web Services",
    short: "AWS",
    icon: "🟠",
    color: "#f59e0b",
    description: "A broad cloud platform with scalable infrastructure and a large service ecosystem.",
    strengths: ["Wide service selection", "Scalable infrastructure", "Large ecosystem"],
    bestFor: "Startups and enterprises",
  },
  {
    name: "Microsoft Azure",
    short: "Azure",
    icon: "🔷",
    color: "#3b82f6",
    description: "A cloud platform with strong Microsoft and enterprise integration.",
    strengths: ["Microsoft integration", "Hybrid cloud options", "Enterprise tooling"],
    bestFor: "Microsoft-based businesses",
  },
  {
    name: "Google Cloud",
    short: "GCP",
    icon: "🌐",
    color: "#22c55e",
    description: "A cloud platform with strong data analytics and AI capabilities.",
    strengths: ["Data analytics", "AI and ML services", "Container ecosystem"],
    bestFor: "AI and data-driven applications",
  },
];

export default function Home() {
  const [users, setUsers] = useState(100);
  const [peak, setPeak] = useState(50);
  const [storage, setStorage] = useState(100);
  const [transfer, setTransfer] = useState(200);

  const [apiResult, setApiResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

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

  const comparison = apiResult?.providerComparison || [];

  const maxCost = Math.max(
    1,
    ...comparison.map((provider) =>
      Number(provider.estimatedMonthlyCost) || 0
    )
  );

  function formatINR(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  }

  // PDF REPORT DOWNLOAD
  function downloadPDFReport() {
    if (!apiResult) return;

    const reportWindow = window.open("", "_blank");

    if (!reportWindow) {
      setApiError(
        "Please allow pop-ups in your browser to download the PDF report."
      );
      return;
    }

    const escapeHTML = (value) =>
      String(value ?? "N/A").replace(/[&<>"']/g, (char) => {
        const entities = {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        };

        return entities[char];
      });

    const comparisonRows = comparison
      .map(
        (provider) => `
          <tr>
            <td>${escapeHTML(provider.name)}</td>
            <td>${escapeHTML(
              formatINR(provider.estimatedMonthlyCost)
            )}</td>
            <td>${escapeHTML(
              provider.pricingType || "Illustrative demo estimate"
            )}</td>
          </tr>
        `
      )
      .join("");

    const reportHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>CloudWise Cost Report</title>
        <meta charset="UTF-8" />
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 35px;
            color: #172033;
          }

          h1 {
            color: #0284c7;
          }

          h2 {
            margin-top: 30px;
            border-bottom: 2px solid #0284c7;
            padding-bottom: 8px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
          }

          th, td {
            border: 1px solid #cbd5e1;
            padding: 12px;
            text-align: left;
          }

          th {
            background: #e0f2fe;
          }

          pre {
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            background: #f1f5f9;
            padding: 15px;
            border-radius: 8px;
          }

          .note {
            margin-top: 25px;
            color: #64748b;
            font-size: 12px;
            line-height: 1.6;
          }

          @media print {
            body {
              padding: 10px;
            }

            h2 {
              break-after: avoid;
            }

            tr {
              break-inside: avoid;
            }
          }
        </style>
      </head>

      <body>
        <h1>☁ CloudWise</h1>
        <p>Cloud Cost Estimation Report</p>
        <p>Generated: ${escapeHTML(
          new Date().toLocaleString("en-IN")
        )}</p>

        <h2>1. Workload Summary</h2>

        <table>
          <tr>
            <th>Parameter</th>
            <th>Value</th>
          </tr>

          <tr>
            <td>Users</td>
            <td>${escapeHTML(apiResult.parameters?.users)}</td>
          </tr>

          <tr>
            <td>Peak Requests / Second</td>
            <td>${escapeHTML(apiResult.parameters?.peak)}</td>
          </tr>

          <tr>
            <td>Storage (GB)</td>
            <td>${escapeHTML(apiResult.parameters?.storage)}</td>
          </tr>

          <tr>
            <td>Data Transfer (GB)</td>
            <td>${escapeHTML(apiResult.parameters?.transfer)}</td>
          </tr>
        </table>

        <h2>2. Recommended Cloud Option</h2>

        <pre>${escapeHTML(
          JSON.stringify(apiResult.cheapest, null, 2)
        )}</pre>

        <h2>3. Cloud Provider Comparison</h2>

        <table>
          <tr>
            <th>Provider</th>
            <th>Estimated Monthly Cost</th>
            <th>Pricing Type</th>
          </tr>

          ${
            comparisonRows ||
            "<tr><td colspan='3'>No comparison data available</td></tr>"
          }
        </table>

        <h2>4. Available Cloud Options</h2>

        <pre>${escapeHTML(
          JSON.stringify(apiResult.options, null, 2)
        )}</pre>

        <h2>5. Instance Details</h2>

        <pre>${escapeHTML(
          JSON.stringify(apiResult.instances, null, 2)
        )}</pre>

        <p class="note">
          Disclaimer: Provider comparisons are illustrative demo estimates
          calculated using fixed multipliers. They are not actual AWS,
          Microsoft Azure or Google Cloud quotations or live prices.
          Actual costs depend on region, services, configuration and usage.
        </p>

        <p class="note">
          Generated by CloudWise - ABES Cloud Hackathon 2026
        </p>
      </body>
      </html>
    `;

    reportWindow.document.write(reportHTML);
    reportWindow.document.close();
    reportWindow.focus();

    setTimeout(() => {
      reportWindow.print();
    }, 500);
  }

  return (
    <main style={styles.main}>
      {/* NAVBAR */}
      <nav style={styles.nav}>
        <div style={styles.brand}>
          <span style={styles.brandIcon}>☁</span>
          <span>CloudWise</span>
        </div>

        <span style={styles.navTag}>
          CLOUD INTELLIGENCE PLATFORM
        </span>
      </nav>

      {/* HERO */}
      <section style={styles.hero}>
        <div style={styles.heroBadge}>
          ✦ SMART CLOUD COST ADVISOR
        </div>

        <h1 style={styles.heroTitle}>
          Make Smarter{" "}
          <span style={styles.gradient}>
            Cloud Decisions.
          </span>
        </h1>

        <p style={styles.heroText}>
          Analyze your workload, estimate infrastructure costs
          and compare leading cloud platforms — all in one place.
        </p>

        <div style={styles.heroStats}>
          <div>
            <strong>03</strong>
            <span>Cloud Providers</span>
          </div>

          <div>
            <strong>01</strong>
            <span>Smart Advisor</span>
          </div>

          <div>
            <strong>24/7</strong>
            <span>Cloud Ready</span>
          </div>
        </div>
      </section>

      {/* PROVIDERS */}
      <section style={styles.section}>
        <div style={styles.sectionHeading}>
          <div>
            <p style={styles.eyebrow}>EXPLORE PLATFORMS</p>
            <h2>Compare Cloud Providers</h2>
          </div>

          <span style={styles.sectionNumber}>01 / 03</span>
        </div>

        <div style={styles.providerGrid}>
          {providers.map((provider) => (
            <article
              key={provider.short}
              style={styles.providerCard}
            >
              <div
                style={{
                  ...styles.providerIcon,
                  background: provider.color + "18",
                }}
              >
                {provider.icon}
              </div>

              <p style={styles.providerShort}>
                {provider.short}
              </p>

              <h3>{provider.name}</h3>

              <p style={styles.providerDescription}>
                {provider.description}
              </p>

              <h4>Key strengths</h4>

              {provider.strengths.map((item) => (
                <p key={item} style={styles.strength}>
                  <span style={{ color: provider.color }}>
                    ✓
                  </span>
                  {item}
                </p>
              ))}

              <div style={styles.bestFor}>
                <span>BEST SUITED FOR</span>
                <p>{provider.bestFor}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CALCULATOR */}
      <section style={styles.section}>
        <div style={styles.sectionHeading}>
          <div>
            <p style={styles.eyebrow}>COST INTELLIGENCE</p>
            <h2>Estimate Your Cloud Cost</h2>
          </div>

          <span style={styles.sectionNumber}>02 / 03</span>
        </div>

        <div style={styles.calculator}>
          <div style={styles.calculatorIntro}>
            <div>
              <h3>Configure Your Workload</h3>

              <p>
                Enter your application requirements to calculate
                your estimated monthly cloud cost.
              </p>
            </div>

            <span style={styles.calculatorIcon}>⚙️</span>
          </div>

          <div style={styles.inputGrid}>
            <InputField
              label="Number of Users"
              value={users}
              onChange={setUsers}
              min="1"
            />

            <InputField
              label="Peak Requests / Second"
              value={peak}
              onChange={setPeak}
              min="1"
            />

            <InputField
              label="Storage (GB)"
              value={storage}
              onChange={setStorage}
              min="0"
            />

            <InputField
              label="Data Transfer (GB)"
              value={transfer}
              onChange={setTransfer}
              min="0"
            />
          </div>

          <button
            style={{
              ...styles.calculateButton,
              opacity: loading ? 0.7 : 1,
            }}
            onClick={calculateCloudCost}
            disabled={loading}
          >
            {loading
              ? "Calculating..."
              : "✦ Calculate Cloud Cost →"}
          </button>

          {apiError && (
            <div style={styles.error}>
              ⚠ {apiError}
            </div>
          )}
        </div>
      </section>

      {/* RESULTS */}
      {apiResult && (
        <>
          <section style={styles.section}>
            <div style={styles.sectionHeading}>
              <div>
                <p style={styles.eyebrow}>ANALYSIS COMPLETE</p>
                <h2>Your Cloud Cost Results</h2>
              </div>

              <span style={styles.successTag}>
                ✓ SUCCESS
              </span>
            </div>

            <div style={styles.resultsCard}>
              <h3>Workload Summary</h3>

              <button
                onClick={downloadPDFReport}
                style={styles.pdfButton}
              >
                📄 Download PDF Report
              </button>

              <div style={styles.resultGrid}>
                <Result
                  label="Users"
                  value={apiResult.parameters?.users}
                />

                <Result
                  label="Peak RPS"
                  value={apiResult.parameters?.peak}
                />

                <Result
                  label="Storage (GB)"
                  value={apiResult.parameters?.storage}
                />

                <Result
                  label="Transfer (GB)"
                  value={apiResult.parameters?.transfer}
                />
              </div>

              <div style={styles.recommendation}>
                <p style={styles.eyebrow}>
                  RECOMMENDED OPTION
                </p>

                <pre style={styles.pre}>
                  {JSON.stringify(
                    apiResult.cheapest,
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </section>

          {/* PROVIDER COMPARISON */}
          <section style={styles.section}>
            <div style={styles.sectionHeading}>
              <div>
                <p style={styles.eyebrow}>
                  PROVIDER COST ANALYSIS
                </p>

                <h2>AWS vs Azure vs Google Cloud</h2>
              </div>
            </div>

            {comparison.length > 0 ? (
              <>
                <div style={styles.comparisonGrid}>
                  {comparison.map((provider) => {
                    const isCheapest =
                      apiResult.cheapestProvider?.name ===
                      provider.name;

                    return (
                      <article
                        key={provider.name}
                        style={{
                          ...styles.comparisonCard,
                          borderColor: isCheapest
                            ? "#22c55e"
                            : "#263750",
                        }}
                      >
                        {isCheapest && (
                          <span style={styles.winnerTag}>
                            ★ LOWEST ESTIMATE
                          </span>
                        )}

                        <h3>{provider.name}</h3>

                        <p style={styles.costLabel}>
                          Estimated Monthly Cost
                        </p>

                        <h2
                          style={{
                            ...styles.costValue,
                            color: provider.color,
                          }}
                        >
                          {formatINR(
                            provider.estimatedMonthlyCost
                          )}
                        </h2>

                        <p style={styles.demoLabel}>
                          Demo estimate · INR
                        </p>
                      </article>
                    );
                  })}
                </div>

                {/* BAR CHART */}
                <div style={styles.chartCard}>
                  <h3>Monthly Cost Comparison</h3>

                  <p style={styles.chartDescription}>
                    Compare the estimated monthly cost of each
                    cloud provider.
                  </p>

                  {comparison.map((provider) => {
                    const percentage =
                      (Number(
                        provider.estimatedMonthlyCost
                      ) /
                        maxCost) *
                      100;

                    return (
                      <div
                        key={provider.name}
                        style={styles.barGroup}
                      >
                        <div style={styles.barHeader}>
                          <strong>{provider.name}</strong>

                          <strong>
                            {formatINR(
                              provider.estimatedMonthlyCost
                            )}
                          </strong>
                        </div>

                        <div style={styles.barBackground}>
                          <div
                            style={{
                              ...styles.bar,
                              width: `${percentage}%`,
                              background: provider.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div style={styles.winnerBox}>
                    <span>🏆</span>

                    <div>
                      <strong>
                        Lowest illustrative estimate
                      </strong>

                      <p>
                        {apiResult.cheapestProvider?.name ||
                          "Not available"}{" "}
                        —{" "}
                        {formatINR(
                          apiResult.cheapestProvider
                            ?.estimatedMonthlyCost
                        )}
                        /month
                      </p>
                    </div>
                  </div>

                  <p style={styles.disclaimer}>
                    Important: These are illustrative demo
                    estimates calculated using fixed multipliers
                    on your backend&apos;s cheapest option. They are
                    NOT actual AWS, Azure or Google Cloud
                    quotations or live provider prices. Real
                    prices vary by region, service, configuration
                    and usage.
                  </p>
                </div>
              </>
            ) : (
              <div style={styles.chartCard}>
                Provider comparison data is not available.
                Check your backend API response.
              </div>
            )}
          </section>

          {/* SERVICE OPTIONS */}
          <section style={styles.section}>
            <div style={styles.resultsCard}>
              <h3>Available Cloud Service Options</h3>

              <pre style={styles.preBox}>
                {JSON.stringify(
                  apiResult.options,
                  null,
                  2
                )}
              </pre>

              <h3>Instance Details</h3>

              <pre style={styles.preBox}>
                {JSON.stringify(
                  apiResult.instances,
                  null,
                  2
                )}
              </pre>

              <button
                style={styles.clearButton}
                onClick={() => setApiResult(null)}
              >
                Clear Results
              </button>
            </div>
          </section>
        </>
      )}

      {/* FEATURES */}
      <section style={styles.section}>
        <div style={styles.sectionHeading}>
          <div>
            <p style={styles.eyebrow}>WHY CLOUDWISE</p>
            <h2>Built for Better Decisions</h2>
          </div>

          <span style={styles.sectionNumber}>03 / 03</span>
        </div>

        <div style={styles.featureGrid}>
          <Feature
            icon="📊"
            title="Cost Estimation"
            text="Estimate infrastructure expenses using your workload parameters."
          />

          <Feature
            icon="☁️"
            title="Cloud Comparison"
            text="Explore AWS, Azure and Google Cloud capabilities and demo cost estimates."
          />

          <Feature
            icon="⚡"
            title="Smart Recommendations"
            text="Use workload-based calculations to identify suitable options."
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer style={styles.footer}>
        <h2>☁ CloudWise</h2>

        <p>
          Making cloud decisions simpler, smarter and clearer.
        </p>

        <p>Built for ABES Cloud Hackathon 2026</p>

        <span>
          © 2026 CloudWise. All rights reserved.
        </span>
      </footer>
    </main>
  );
}

// INPUT FIELD
function InputField({ label, value, onChange, min }) {
  return (
    <div>
      <label style={styles.label}>
        {label}
      </label>

      <input
        style={styles.input}
        type="number"
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

// RESULT CARD
function Result({ label, value }) {
  return (
    <div style={styles.resultBox}>
      <p>{label}</p>
      <h3>{value ?? "N/A"}</h3>
    </div>
  );
}

// FEATURE CARD
function Feature({ icon, title, text }) {
  return (
    <article style={styles.featureCard}>
      <span style={styles.featureIcon}>
        {icon}
      </span>

      <h3>{title}</h3>

      <p>{text}</p>
    </article>
  );
}

// ALL STYLES
const styles = {
  main: {
    minHeight: "100vh",
    background: "#080e1d",
    color: "#f8fafc",
    fontFamily: "Arial, sans-serif",
    padding: "0 6%",
  },

  nav: {
    minHeight: "75px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid #1e293b",
    flexWrap: "wrap",
    gap: "10px",
  },

  brand: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "25px",
    fontWeight: "bold",
  },

  brandIcon: {
    color: "#38bdf8",
    fontSize: "32px",
  },

  navTag: {
    color: "#94a3b8",
    fontSize: "11px",
    letterSpacing: "2px",
  },

  hero: {
    textAlign: "center",
    padding: "85px 10px 75px",
    maxWidth: "850px",
    margin: "auto",
  },

  heroBadge: {
    display: "inline-block",
    padding: "10px 17px",
    background: "#172554",
    borderRadius: "30px",
    color: "#7dd3fc",
    fontSize: "11px",
    letterSpacing: "2px",
  },

  heroTitle: {
    fontSize: "clamp(34px, 6vw, 58px)",
    lineHeight: 1.15,
    margin: "25px 0",
  },

  gradient: {
    color: "#38bdf8",
  },

  heroText: {
    color: "#94a3b8",
    fontSize: "17px",
    lineHeight: 1.8,
  },

  heroStats: {
    display: "flex",
    justifyContent: "center",
    gap: "55px",
    flexWrap: "wrap",
    marginTop: "45px",
  },

  section: {
    maxWidth: "1150px",
    margin: "0 auto 75px",
  },

  sectionHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "25px",
  },

  eyebrow: {
    color: "#38bdf8",
    fontSize: "11px",
    letterSpacing: "2px",
    fontWeight: "bold",
  },

  sectionNumber: {
    color: "#64748b",
    fontSize: "12px",
  },

  providerGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: "20px",
  },

  providerCard: {
    background: "#111c30",
    border: "1px solid #263750",
    borderRadius: "16px",
    padding: "25px",
  },

  providerIcon: {
    width: "55px",
    height: "55px",
    display: "grid",
    placeItems: "center",
    borderRadius: "14px",
    fontSize: "26px",
  },

  providerShort: {
    color: "#38bdf8",
    fontSize: "12px",
    fontWeight: "bold",
    marginTop: "20px",
  },

  providerDescription: {
    color: "#94a3b8",
    lineHeight: 1.6,
    minHeight: "75px",
    fontSize: "14px",
  },

  strength: {
    display: "flex",
    gap: "10px",
    color: "#cbd5e1",
    fontSize: "13px",
  },

  bestFor: {
    background: "#17243a",
    borderRadius: "10px",
    padding: "15px",
    marginTop: "20px",
  },

  calculator: {
    background: "#111c30",
    border: "1px solid #263750",
    borderRadius: "18px",
    padding: "30px",
  },

  calculatorIntro: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginBottom: "30px",
  },

  calculatorIcon: {
    fontSize: "35px",
  },

  inputGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "22px",
  },

  label: {
    display: "block",
    marginBottom: "10px",
    color: "#cbd5e1",
    fontSize: "14px",
    fontWeight: "bold",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "14px",
    background: "#080e1d",
    border: "1px solid #334155",
    borderRadius: "9px",
    color: "#ffffff",
    fontSize: "16px",
  },

  calculateButton: {
    width: "100%",
    marginTop: "30px",
    padding: "17px",
    background: "#0284c7",
    color: "white",
    border: "none",
    borderRadius: "9px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  pdfButton: {
    marginTop: "15px",
    marginBottom: "15px",
    padding: "14px 22px",
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "9px",
    fontSize: "15px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  error: {
    color: "#fca5a5",
    marginTop: "20px",
    background: "#451a1a",
    padding: "15px",
    borderRadius: "8px",
  },

  successTag: {
    color: "#4ade80",
    fontSize: "12px",
  },

  resultsCard: {
    background: "#111c30",
    border: "1px solid #263750",
    padding: "25px",
    borderRadius: "16px",
    overflow: "hidden",
  },

  resultGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: "12px",
    margin: "20px 0",
  },

  resultBox: {
    background: "#17243a",
    padding: "15px",
    borderRadius: "10px",
  },

  recommendation: {
    background: "#123047",
    padding: "20px",
    borderRadius: "12px",
    margin: "25px 0",
    overflowX: "auto",
  },

  pre: {
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    color: "#bae6fd",
    fontSize: "13px",
  },

  preBox: {
    whiteSpace: "pre-wrap",
    overflowX: "auto",
    overflowWrap: "anywhere",
    background: "#080e1d",
    padding: "18px",
    borderRadius: "10px",
    color: "#cbd5e1",
    fontSize: "13px",
  },

  comparisonGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "18px",
  },

  comparisonCard: {
    position: "relative",
    background: "#111c30",
    border: "1px solid #263750",
    borderRadius: "15px",
    padding: "24px",
    overflow: "hidden",
  },

  winnerTag: {
    display: "inline-block",
    color: "#4ade80",
    fontSize: "10px",
    fontWeight: "bold",
    marginBottom: "15px",
  },

  costLabel: {
    color: "#94a3b8",
    fontSize: "13px",
    marginTop: "25px",
  },

  costValue: {
    fontSize: "25px",
    overflowWrap: "anywhere",
  },

  demoLabel: {
    color: "#64748b",
    fontSize: "11px",
  },

  chartCard: {
    background: "#111c30",
    border: "1px solid #263750",
    borderRadius: "16px",
    padding: "25px",
    marginTop: "22px",
  },

  chartDescription: {
    color: "#94a3b8",
    fontSize: "13px",
  },

  barGroup: {
    marginTop: "25px",
  },

  barHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    flexWrap: "wrap",
    fontSize: "13px",
    marginBottom: "10px",
  },

  barBackground: {
    height: "14px",
    width: "100%",
    background: "#263750",
    borderRadius: "20px",
    overflow: "hidden",
  },

  bar: {
    height: "100%",
    borderRadius: "20px",
    transition: "width 0.5s ease",
  },

  winnerBox: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    background: "#123047",
    borderRadius: "12px",
    padding: "18px",
    marginTop: "30px",
  },

  disclaimer: {
    color: "#94a3b8",
    fontSize: "12px",
    lineHeight: 1.7,
    marginTop: "22px",
    borderTop: "1px solid #263750",
    paddingTop: "15px",
  },

  clearButton: {
    padding: "12px 20px",
    background: "#334155",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  },

  featureGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "20px",
  },

  featureCard: {
    background: "#111c30",
    border: "1px solid #263750",
    padding: "25px",
    borderRadius: "14px",
  },

  featureIcon: {
    fontSize: "30px",
  },

  footer: {
    borderTop: "1px solid #263750",
    textAlign: "center",
    padding: "40px 10px",
    color: "#94a3b8",
    lineHeight: 1.8,
  },
};
