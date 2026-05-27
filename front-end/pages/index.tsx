import { useEffect, useState } from "react";
import { io } from "socket.io-client"; // npm install socket.io-client

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/leads");
        const json = await res.json();
        setLeads(json.data);
      } catch (err) {
        setError("Failed to fetch leads");
      } finally {
        setLoading(false);
      }
    };
    fetchLeads();

    const socket = io("http://localhost:5000");

    socket.on("leadsUpdated", (updatedLeads) => {
      if (document.visibilityState === "visible") {
        setLeads(updatedLeads);
        setFlash(true);
        setTimeout(() => setFlash(false), 1000);
      }
    });

    return () => {
      socket.off("leadsUpdated");
      socket.disconnect();
    };
  }, []);

  if (loading) return (
    <div style={styles.center}>
      <div style={styles.spinner} />
      <p style={{ color: "#94a3b8", marginTop: "12px" }}>Loading leads...</p>
    </div>
  );

  if (error) return (
    <div style={styles.center}>
      <p style={{ color: "#f87171" }}>{error}</p>
    </div>
  );

  const fields = leads.length > 0
    ? Object.keys(leads[0]).filter((k) => k !== "_id")
    : [];

  return (
    <div style={styles.page}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Header */}
      <div style={styles.header}>
        <h1 style={styles.title}>Leads</h1>
        <span style={styles.badge}>{leads.length} total</span>
        <span style={{
          ...styles.dot,
          background: flash ? "#22c55e" : "#334155",
          boxShadow: flash ? "0 0 8px #22c55e" : "none",
        }} />
        {flash && <span style={styles.liveText}>Live updated!</span>}
      </div>

      {/* Cards Grid */}
      {leads.length === 0 ? (
        <p style={{ color: "#64748b" }}>No leads found.</p>
      ) : (
        <div style={styles.grid}>
          {leads.map((lead, index) => (
            <div key={lead._id} style={styles.card}>

              {/* Card Top */}
              <div style={styles.cardTop}>
                <div style={styles.avatar}>
                  {(lead.name || lead.email || "L")[0].toUpperCase()}
                </div>
                <span style={styles.index}>#{index + 1}</span>
              </div>

              {/* Card Body */}
              <div style={styles.cardBody}>
                {fields.map((key) => (
                  <div key={key} style={styles.field}>
                    <span style={styles.label}>{key}</span>
                    <span style={styles.value}>{String(lead[key] ?? "—")}</span>
                  </div>
                ))}
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#0f172a",
    padding: "40px 24px",
    fontFamily: "'Segoe UI', sans-serif",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "32px",
  },
  title: {
    color: "#f1f5f9",
    fontSize: "28px",
    fontWeight: "700",
    margin: 0,
  },
  badge: {
    background: "#1e293b",
    color: "#64748b",
    padding: "4px 12px",
    borderRadius: "999px",
    fontSize: "13px",
    border: "1px solid #334155",
  },
  dot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    transition: "all 0.3s",
  },
  liveText: {
    color: "#22c55e",
    fontSize: "13px",
    fontWeight: "600",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: "20px",
  },
  card: {
    background: "#1e293b",
    borderRadius: "16px",
    border: "1px solid #334155",
    overflow: "hidden",
    transition: "transform 0.2s, box-shadow 0.2s",
  },
  cardTop: {
    background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
    padding: "20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  avatar: {
    width: "44px",
    height: "44px",
    borderRadius: "50%",
    background: "rgba(255,255,255,0.2)",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
    fontWeight: "700",
  },
  index: {
    color: "rgba(255,255,255,0.6)",
    fontSize: "13px",
    fontWeight: "600",
  },
  cardBody: {
    padding: "16px 20px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  label: {
    color: "#64748b",
    fontSize: "11px",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    fontWeight: "600",
  },
  value: {
    color: "#e2e8f0",
    fontSize: "14px",
    wordBreak: "break-word",
  },
  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    background: "#0f172a",
  },
  spinner: {
    width: "36px",
    height: "36px",
    border: "3px solid #1e293b",
    borderTop: "3px solid #3b82f6",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
};