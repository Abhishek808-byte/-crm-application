import { useCallback, useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { ZoomIn, ZoomOut, RefreshCw, X, Mail, Activity, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { API_BASE } from "../../lib/constants";

// ─── Node sizes ───────────────────────────────────────────────────────────────
const NODE_RADIUS = {
  person:    38,
  category:  26,
  attribute: 19,
};

function radius(d) {
  return NODE_RADIUS[d.type] || 16;
}

// ─── Profile card (top-left) ──────────────────────────────────────────────────
function ProfileCard({ meta, stageColor }) {
  if (!meta) return null;
  return (
    <div style={{
      position: "absolute", top: 12, left: 12, zIndex: 30,
      background: "#fff",
      border: "1.5px solid #E5E7EB",
      borderRadius: 14,
      padding: "12px 16px",
      minWidth: 190,
      maxWidth: 230,
      boxShadow: "0 4px 20px rgba(0,0,0,.08)",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <div style={{
          width: 40, height: 40, borderRadius: "50%",
          background: stageColor || "#6366F1",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 17, fontWeight: 800, color: "#fff", flexShrink: 0,
        }}>
          {(meta.name || "?")[0].toUpperCase()}
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#111827" }}>{meta.name}</div>
          <div style={{ fontSize: 11, color: "#6B7280" }}>{meta.title || "—"}</div>
        </div>
      </div>
      {[
        ["🏢", meta.company],
        ["📊", meta.stage],
        ["✉", meta.email],
        ["📞", meta.phone],
      ].filter(([, v]) => v).map(([icon, val]) => (
        <div key={val} style={{ display: "flex", gap: 7, alignItems: "flex-start", marginBottom: 4 }}>
          <span style={{ fontSize: 11 }}>{icon}</span>
          <span style={{ fontSize: 11.5, color: "#374151", wordBreak: "break-all" }}>{val}</span>
        </div>
      ))}
      <div style={{
        marginTop: 8, display: "inline-block",
        padding: "2px 10px", borderRadius: 20,
        background: (stageColor || "#6366F1") + "20",
        color: stageColor || "#6366F1",
        fontSize: 10.5, fontWeight: 700,
        border: `1px solid ${(stageColor || "#6366F1")}50`,
      }}>
        {meta.stage}
      </div>
    </div>
  );
}

// ─── Legend ───────────────────────────────────────────────────────────────────
function Legend({ items }) {
  return (
    <div style={{
      position: "absolute", bottom: 14, left: 14, zIndex: 30,
      background: "rgba(255,255,255,0.95)",
      border: "1px solid #E5E7EB",
      borderRadius: 10, padding: "8px 12px",
      display: "flex", flexDirection: "column", gap: 5,
      backdropFilter: "blur(4px)",
      boxShadow: "0 2px 10px rgba(0,0,0,.06)",
    }}>
      {items.map(({ label, color }) => (
        <div key={label} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11, color: "#374151" }}>
          <svg width={14} height={14}>
            <circle cx={7} cy={7} r={6} fill={color} />
          </svg>
          {label}
        </div>
      ))}
    </div>
  );
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
function Tooltip({ tip }) {
  if (!tip) return null;
  return (
    <div style={{
      position: "absolute",
      left: tip.x + 14, top: tip.y - 10,
      background: "#1E293B", color: "#fff",
      padding: "7px 12px", borderRadius: 9,
      fontSize: 12, pointerEvents: "none", zIndex: 60,
      boxShadow: "0 8px 20px rgba(0,0,0,.22)",
      maxWidth: 220, lineHeight: 1.5,
    }}>
      <div style={{ fontWeight: 700 }}>{tip.label}</div>
      {tip.sub && <div style={{ fontSize: 10.5, color: "#94A3B8", marginTop: 2 }}>{tip.sub}</div>}
    </div>
  );
}

// ─── Node detail side panel ───────────────────────────────────────────────────
function NodeDetailPanel({ node, graphData, meta, stageColor, onClose }) {
  const [openSections, setOpenSections] = useState({});

  if (!node) return null;

  const personName = meta?.name || "";
  const color = node.type === "person" ? (stageColor || "#6366F1") : (node.fillColor || "#6366F1");

  // ── Helpers ────────────────────────────────────────────────────────────────

  // Collect attribute nodes connected to a given node id
  const getAttrs = (nodeId) => {
    if (!graphData) return [];
    const connectedIds = new Set();
    graphData.links.forEach(l => {
      const src = typeof l.source === "object" ? l.source.id : l.source;
      const tgt = typeof l.target === "object" ? l.target.id : l.target;
      if (src === nodeId) connectedIds.add(tgt);
      if (tgt === nodeId) connectedIds.add(src);
    });
    return graphData.nodes.filter(n => connectedIds.has(n.id) && n.type === "attribute");
  };

  // All category nodes + their attributes (for person-node full view)
  const categories = graphData
    ? graphData.nodes
        .filter(n => n.type === "category")
        .map(cat => ({ ...cat, attrs: getAttrs(cat.id) }))
    : [];

  const toggle = id => setOpenSections(s => ({ ...s, [id]: !s[id] }));

  // ── Sub-components ─────────────────────────────────────────────────────────

  const FieldRow = ({ label, value }) => !value ? null : (
    <div style={{ marginBottom: 8 }}>
      <div style={{ fontSize: 9.5, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 }}>
        {label}
      </div>
      <div style={{ padding: "7px 10px", background: "#F9FAFB", borderRadius: 7, border: "1px solid #F0F0F0", fontSize: 12.5, color: "#111827", fontWeight: 500 }}>
        {value}
      </div>
    </div>
  );

  const Section = ({ cat }) => {
    const isPersonal = (cat.catLabel || cat.label || "").toLowerCase() === "personal";
    const isOpen = isPersonal || !!openSections[cat.id];
    return (
      <div style={{ marginBottom: 6, border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
        {/* Header — no toggle for Personal, arrow-only for others */}
        <div
          onClick={isPersonal ? undefined : () => toggle(cat.id)}
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "8px 12px", background: isOpen ? "#F8F9FA" : "#fff",
            cursor: isPersonal ? "default" : "pointer",
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: 0.7 }}>
            {cat.catLabel || cat.label}
          </span>
          {!isPersonal && (
            <span style={{ fontSize: 11, color: "#9CA3AF", lineHeight: 1 }}>
              {isOpen ? "▲" : "▼"}
            </span>
          )}
        </div>
        {/* Fields */}
        {isOpen && (
          <div style={{ padding: "8px 12px 10px", borderTop: "1px solid #F0F0F0" }}>
            {cat.attrs.length > 0
              ? cat.attrs.map(attr => (
                  <FieldRow key={attr.id} label={attr.fieldName || attr.label} value={attr.label} />
                ))
              : <div style={{ fontSize: 12, color: "#9CA3AF", padding: "6px 0" }}>No details</div>
            }
          </div>
        )}
      </div>
    );
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{
      width: 320, flexShrink: 0,
      background: "#fff", borderLeft: "1px solid #E5E7EB",
      boxShadow: "-4px 0 16px rgba(0,0,0,0.07)",
      display: "flex", flexDirection: "column", overflow: "hidden",
    }}>
      {/* Header bar */}
      <div style={{
        padding: "11px 16px", borderBottom: "1px solid #F0F0F0",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexShrink: 0, background: "#FAFAFA",
      }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: 0.9 }}>
          {node.type === "person" ? "Full Profile" : "Details"}
        </span>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF", fontSize: 16, lineHeight: 1, padding: 0 }}>
          ✕
        </button>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 14px" }}>

        {/* ── PERSON NODE: avatar + all category sections ───────────────── */}
        {node.type === "person" && (
          <>
            {/* Avatar + name */}
            <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 14, padding: "10px 12px", background: "#F8F9FA", borderRadius: 10, border: "1px solid #F0F0F0" }}>
              <div style={{
                width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
                background: color, display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 17, fontWeight: 800, color: "#fff",
              }}>
                {(meta?.name || "?")[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#111827" }}>{meta?.name}</div>
                {meta?.title && (
                  <div style={{ fontSize: 11, color: "#6B7280", marginTop: 2 }}>{meta.title}</div>
                )}
              </div>
            </div>

            {/* One collapsible section per category node */}
            {categories.map(cat => <Section key={cat.id} cat={cat} />)}
          </>
        )}

        {/* ── CATEGORY NODE: parent name + flat attribute list ──────────── */}
        {node.type === "category" && (
          <>
            {personName && (
              <div style={{ fontSize: 11, color: "#9CA3AF", fontWeight: 600, marginBottom: 4, letterSpacing: 0.2 }}>
                {personName}
              </div>
            )}
            <div style={{ fontSize: 15, fontWeight: 800, color: color, marginBottom: 16 }}>
              {node.catLabel || node.label}
            </div>
            {getAttrs(node.id).length > 0
              ? getAttrs(node.id).map(attr => (
                  <FieldRow key={attr.id} label={attr.fieldName || attr.label} value={attr.label} />
                ))
              : <div style={{ fontSize: 12, color: "#9CA3AF", textAlign: "center", padding: "24px 0" }}>No details available</div>
            }
          </>
        )}

      </div>
    </div>
  );
}

// ─── Contact history panel (right rail) ──────────────────────────────────────
function ContactHistoryPanel({ leadId }) {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]         = useState("activity"); // "activity" | "emails"

  useEffect(() => {
    if (!leadId) return;
    const rawId = String(leadId).replace(/^lead:/, "");
    setLoading(true);
    fetch(`${API_BASE}/leads/${rawId}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { setHistory(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [leadId]);

  const ACT_ICON = {
    email_sent:      { Icon: Mail,          color: "#2563EB" },
    email_drafted:   { Icon: Mail,          color: "#7C3AED" },
    icp_scored:      { Icon: Activity,      color: "#059669" },
    enriched:        { Icon: Activity,      color: "#0891B2" },
    ai_kruise_update:{ Icon: CheckCircle,   color: "#059669" },
    note_added:      { Icon: Clock,         color: "#D97706" },
    created:         { Icon: CheckCircle,   color: "#6B7280" },
  };

  const activities = history?.activities || [];
  const emails     = history?.emails     || [];
  const emailsSent = emails.filter(e => e.status === "sent" || e.type === "sent");

  const tabs = [
    { key: "activity", label: "Activity",       count: activities.length },
    { key: "emails",   label: "Emails Sent",    count: emailsSent.length },
  ];

  return (
    <div style={{
      width: 280, flexShrink: 0,
      background: "#fff", borderLeft: "1px solid #E5E7EB",
      display: "flex", flexDirection: "column", overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{ padding: "11px 14px 0", borderBottom: "1px solid #F0F0F0", flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 }}>
          Contact History
        </div>
        <div style={{ display: "flex", gap: 0 }}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              flex: 1, padding: "6px 4px", fontSize: 11.5, fontWeight: tab === t.key ? 700 : 500,
              color: tab === t.key ? "#2563EB" : "#6B7280",
              background: "none", border: "none", borderBottom: `2px solid ${tab === t.key ? "#2563EB" : "transparent"}`,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
            }}>
              {t.label}
              <span style={{ fontSize: 10, background: tab === t.key ? "#EFF6FF" : "#F3F4F6", color: tab === t.key ? "#2563EB" : "#9CA3AF", padding: "1px 5px", borderRadius: 8, fontWeight: 700 }}>
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#9CA3AF", fontSize: 12 }}>Loading…</div>
        ) : tab === "emails" ? (
          emailsSent.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 0" }}>
              <Mail size={24} color="#D1D5DB" />
              <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 8 }}>No emails sent yet</div>
            </div>
          ) : (
            <>
              {/* Stats row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                {[
                  { label: "Total Sent",  value: emailsSent.length,                             color: "#2563EB" },
                  { label: "Drafts",      value: emails.filter(e => e.status === "draft").length, color: "#7C3AED" },
                ].map(s => (
                  <div key={s.label} style={{ background: "#F9FAFB", borderRadius: 8, padding: "8px 10px", border: "1px solid #F0F0F0" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 10, color: "#9CA3AF", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 1 }}>{s.label}</div>
                  </div>
                ))}
              </div>
              {emailsSent.map((em, i) => (
                <div key={i} style={{ marginBottom: 8, background: "#F0F9FF", borderRadius: 8, border: "1px solid #BAE6FD", padding: "9px 11px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <Mail size={11} color="#0284C7" />
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#0C4A6E" }}>Email {i + 1}</span>
                    <span style={{ marginLeft: "auto", fontSize: 10, color: "#059669", fontWeight: 600, background: "#ECFDF5", padding: "1px 6px", borderRadius: 6 }}>Sent</span>
                  </div>
                  {em.subject && (
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: "#0F172A", marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {em.subject}
                    </div>
                  )}
                  {em.sentAt && (
                    <div style={{ fontSize: 10, color: "#64748B" }}>
                      {new Date(em.sentAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                  )}
                </div>
              ))}
            </>
          )
        ) : (
          activities.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 0" }}>
              <Activity size={24} color="#D1D5DB" />
              <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 8 }}>No activity recorded</div>
            </div>
          ) : (
            activities.map((act, i) => {
              const key = (act.activityType || act.type || "").toLowerCase();
              const { Icon, color } = ACT_ICON[key] || { Icon: AlertCircle, color: "#9CA3AF" };
              const title = act.activityTitle || act.label || key.replace(/_/g, " ");
              const desc  = act.description   || act.detail || "";
              const ts    = act.timestamp      || act.createdAt || "";
              return (
                <div key={i} style={{ display: "flex", gap: 9, marginBottom: 10 }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                    <div style={{ width: 24, height: 24, borderRadius: "50%", background: color + "18", border: `1.5px solid ${color}40`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Icon size={11} color={color} />
                    </div>
                    {i < activities.length - 1 && (
                      <div style={{ width: 1.5, flex: 1, background: "#E5E7EB", marginTop: 3, minHeight: 12 }} />
                    )}
                  </div>
                  <div style={{ flex: 1, paddingBottom: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#111827", lineHeight: 1.3 }}>{title}</div>
                    {desc && <div style={{ fontSize: 11, color: "#6B7280", marginTop: 2, lineHeight: 1.4 }}>{desc.length > 80 ? desc.slice(0, 79) + "…" : desc}</div>}
                    {ts && <div style={{ fontSize: 10, color: "#9CA3AF", marginTop: 3 }}>{new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>}
                  </div>
                </div>
              );
            })
          )
        )}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function LeadGraphView({ leadId, leadName, onClose }) {
  const containerRef = useRef(null);
  const svgRef       = useRef(null);
  const zoomRef      = useRef(null);

  const [graphData,     setGraphData]     = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);
  const [tooltip,       setTooltip]       = useState(null);
  const [dimensions,    setDimensions]    = useState({ width: 700, height: 440 });
  const [selectedNode,  setSelectedNode]  = useState(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchGraph = useCallback(() => {
    if (!leadId) return;
    setLoading(true); setError(null);
    const rawId = String(leadId).replace(/^lead:/, "");
    fetch(`${API_BASE}/graph/lead/${rawId}`)
      .then(r => { if (!r.ok) throw new Error(`Error ${r.status}`); return r.json(); })
      .then(data => { setGraphData(data); setLoading(false); })
      .catch(err => { setError(err.message); setLoading(false); });
  }, [leadId]);

  useEffect(() => { fetchGraph(); }, [fetchGraph]);

  // ── Resize ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      if (width > 1 && height > 1) setDimensions({ width, height });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const meta         = graphData?.meta;
  const focusNode    = graphData?.nodes?.find(n => n.isFocus);
  const stageColor   = focusNode?.fillColor || "#6366F1";

  // Legend entries
  const legendItems = graphData
    ? [
        { label: leadName || "Contact", color: stageColor },
        ...graphData.nodes
          .filter(n => n.type === "category")
          .map(n => ({ label: n.catLabel || n.label, color: n.fillColor })),
      ]
    : [];

  // ── D3 render ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!graphData || !svgRef.current || dimensions.width < 10) return;

    const { width, height } = dimensions;
    const svg  = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Defs — subtle drop shadow for person node only
    const defs = svg.append("defs");
    const sh = defs.append("filter").attr("id", "lgv-shadow")
      .attr("x", "-30%").attr("y", "-30%").attr("width", "160%").attr("height", "160%");
    sh.append("feDropShadow")
      .attr("dx", 0).attr("dy", 3)
      .attr("stdDeviation", 5)
      .attr("flood-color", "rgba(0,0,0,0.18)");

    // Zoom
    const zoom = d3.zoom().scaleExtent([0.3, 3]).on("zoom", e => gRoot.attr("transform", e.transform));
    svg.call(zoom);
    zoomRef.current = zoom;

    const gRoot = svg.append("g");

    // Clone data
    const nodes = graphData.nodes.map(n => ({ ...n }));
    const rawLinks = graphData.links.map(l => ({ ...l }));
    const byId  = new Map(nodes.map(n => [n.id, n]));

    const resolvedLinks = rawLinks
      .map(l => ({
        ...l,
        source: byId.get(typeof l.source === "object" ? l.source.id : l.source),
        target: byId.get(typeof l.target === "object" ? l.target.id : l.target),
      }))
      .filter(l => l.source && l.target);

    // Fix person at centre
    const person = nodes.find(n => n.isFocus);
    const cx = width / 2, cy = height / 2;
    if (person) { person.fx = cx; person.fy = cy; person.x = cx; person.y = cy; }

    // Pre-position all nodes so they start near their target — prevents wild initial fling
    const catNodes  = nodes.filter(n => n.type === "category");
    const attrNodes = nodes.filter(n => n.type === "attribute");

    catNodes.forEach((cat, i) => {
      const angle = (2 * Math.PI * i) / catNodes.length - Math.PI / 2;
      cat.x = cx + 155 * Math.cos(angle);
      cat.y = cy + 155 * Math.sin(angle);
    });

    attrNodes.forEach(attr => {
      const parentLink = resolvedLinks.find(l =>
        (l.source.id === attr.id && l.target.type === "category") ||
        (l.target.id === attr.id && l.source.type === "category")
      );
      const parent = parentLink
        ? (parentLink.source.id === attr.id ? parentLink.target : parentLink.source)
        : null;
      const angle = Math.random() * 2 * Math.PI;
      const r = 75;
      attr.x = parent ? parent.x + r * Math.cos(angle) : cx + r * Math.cos(angle);
      attr.y = parent ? parent.y + r * Math.sin(angle) : cy + r * Math.sin(angle);
    });

    // ── Link lines (light gray, like reference) ──────────────────────────
    const linkSel = gRoot.append("g")
      .selectAll("line")
      .data(resolvedLinks)
      .join("line")
      .attr("stroke", "#C8D0DC")
      .attr("stroke-opacity", 0.9)
      .attr("stroke-width", 1.5);

    // ── Node groups ───────────────────────────────────────────────────────
    const nodeSel = gRoot.append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .style("cursor", "pointer")
      .call(d3.drag()
        .on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag",  (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on("end",   (e, d) => { if (!e.active) sim.alphaTarget(0); if (!d.isFocus) { d.fx = null; d.fy = null; } })
      );

    // ── Solid filled circle (single colour, no donut) ─────────────────────
    nodeSel.append("circle")
      .attr("r", d => radius(d))
      .attr("fill", d => d.fillColor || "#818cf8")
      .attr("stroke", "#fff")
      .attr("stroke-width", d => d.isFocus ? 3.5 : 2)
      .style("filter", d => d.isFocus ? "url(#lgv-shadow)" : "none");

    // ── Name label BELOW each node — dark, clear, readable ───────────────
    nodeSel.append("text")
      .attr("text-anchor", "middle")
      .attr("y", d => radius(d) + 16)
      .attr("font-size", d => {
        if (d.type === "person")    return 13;
        if (d.type === "category")  return 10.5;
        return 9.5;
      })
      .attr("font-weight", d => d.type === "person" ? 800 : 700)
      .attr("fill", d => {
        if (d.type === "person")   return "#111827";
        if (d.type === "category") return "#1F2937";
        return "#374151";
      })
      .attr("pointer-events", "none")
      .style("paint-order", "stroke")
      .style("stroke", "#ffffff")
      .style("stroke-width", "3px")
      .style("stroke-linecap", "round")
      .style("stroke-linejoin", "round")
      .text(d => {
        const lbl = d.type === "attribute"
          ? d.label
          : (d.fullName || d.catLabel || d.label);
        return lbl && lbl.length > 16 ? lbl.slice(0, 15) + "…" : (lbl || "");
      });

    // ── Sub-label for person node ("title · company") ─────────────────────
    nodeSel.filter(d => d.type === "person")
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", d => radius(d) + 29)
      .attr("font-size", 9.5)
      .attr("font-weight", 500)
      .attr("fill", "#6B7280")
      .attr("pointer-events", "none")
      .style("paint-order", "stroke")
      .style("stroke", "#ffffff")
      .style("stroke-width", "2.5px")
      .text(d => {
        const parts = [d.details?.title, d.details?.company].filter(Boolean);
        const txt   = parts.join(" · ");
        return txt.length > 22 ? txt.slice(0, 21) + "…" : txt;
      });

    // ── Field name label ABOVE attribute node ─────────────────────────────
    nodeSel.filter(d => d.type === "attribute")
      .append("text")
      .attr("text-anchor", "middle")
      .attr("y", d => -(radius(d) + 5))
      .attr("font-size", 8)
      .attr("font-weight", 600)
      .attr("fill", "#9CA3AF")
      .attr("pointer-events", "none")
      .style("paint-order", "stroke")
      .style("stroke", "#ffffff")
      .style("stroke-width", "2.5px")
      .text(d => d.fieldName || "");

    // ── Hover interactions ────────────────────────────────────────────────
    nodeSel
      .on("mouseenter", (event, d) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        d3.select(event.currentTarget).select("circle")
          .transition().duration(100)
          .attr("stroke", "#4F46E5")
          .attr("stroke-width", 3.5);
        const sub = d.type === "attribute"
          ? `${d.fieldName}: ${d.label}`
          : d.type === "category"
          ? d.catLabel || d.label
          : [d.details?.title, d.details?.company].filter(Boolean).join(" · ");
        setTooltip({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          label: d.fullName || d.catLabel || d.label,
          sub,
        });
      })
      .on("mousemove", (event) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        setTooltip(t => t ? { ...t, x: event.clientX - rect.left, y: event.clientY - rect.top } : null);
      })
      .on("mouseleave", (event, d) => {
        d3.select(event.currentTarget).select("circle")
          .transition().duration(100)
          .attr("stroke", "#fff")
          .attr("stroke-width", d.isFocus ? 3.5 : 2);
        setTooltip(null);
      })
      .on("click", (event, d) => {
        event.stopPropagation();
        setTooltip(null);
        // only person and category nodes open the detail panel
        if (d.type === "person" || d.type === "category") {
          setSelectedNode(prev => prev?.id === d.id ? null : d);
        }
      });

    svg.on("click", () => { setTooltip(null); setSelectedNode(null); });

    // ── Force simulation ──────────────────────────────────────────────────
    const sim = d3.forceSimulation(nodes)
      .alphaDecay(0.045)      // converge ~2× faster than default (0.0228)
      .velocityDecay(0.55)    // higher damping — less overshoot (default 0.4)
      .force("link", d3.forceLink(resolvedLinks).id(n => n.id)
        .distance(d => d.tier === 1 ? 160 : 85)
        .strength(d => d.tier === 1 ? 0.7 : 0.55)
      )
      .force("charge", d3.forceManyBody().strength(n =>
        n.type === "person" ? -400 : n.type === "category" ? -200 : -80
      ))
      .force("center", d3.forceCenter(cx, cy).strength(0.04))
      .force("collision", d3.forceCollide().radius(n => radius(n) + 18));

    sim.on("tick", () => {
      linkSel
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);
      nodeSel.attr("transform", d => `translate(${d.x},${d.y})`);
    });

    const fitView = () => {
      const xs = nodes.map(n => n.x).filter(v => v != null && isFinite(v));
      const ys = nodes.map(n => n.y).filter(v => v != null && isFinite(v));
      if (!xs.length) return;
      const pad = 80;
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      const gW  = Math.max(maxX - minX, 1);
      const gH  = Math.max(maxY - minY, 1);
      const sc  = Math.min((width - pad * 2) / gW, (height - pad * 2) / gH, 1.1);
      const gcx = (minX + maxX) / 2;
      const gcy = (minY + maxY) / 2;
      svg.transition().duration(500).call(
        zoom.transform,
        d3.zoomIdentity.translate(width / 2, height / 2).scale(sc).translate(-gcx, -gcy)
      );
    };

    // Set initial zoom immediately from pre-positioned nodes (no waiting for end)
    fitView();

    let fitted = false;
    sim.on("end", () => {
      if (fitted) return;
      fitted = true;
      fitView();
    });

    return () => sim.stop();
  }, [graphData, dimensions]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div style={{
      display: "flex", flexDirection: "column", height: "100%",
      background: "#F8FAFC", fontFamily: "'Inter', -apple-system, sans-serif",
      position: "relative",
    }}>

      {/* ── Toolbar ────────────────────────────────────────────────────── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "10px 16px",
        background: "#fff", borderBottom: "1px solid #E5E7EB",
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 18 }}>📊</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#111827" }}>
            {leadName || "Contact"} — Profile Graph
          </div>
          <div style={{ fontSize: 10.5, color: "#9CA3AF" }}>
            Personal data visualization
          </div>
        </div>

        {meta?.stage && (
          <span style={{
            padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700,
            background: (stageColor) + "18", color: stageColor,
            border: `1px solid ${stageColor}40`,
          }}>
            {meta.stage}
          </span>
        )}

        <div style={{ display: "flex", gap: 4 }}>
          {[
            [ZoomIn,    "Zoom in",  () => svgRef.current && d3.select(svgRef.current).transition().duration(200).call(zoomRef.current.scaleBy, 1.3)],
            [ZoomOut,   "Zoom out", () => svgRef.current && d3.select(svgRef.current).transition().duration(200).call(zoomRef.current.scaleBy, 0.77)],
            [RefreshCw, "Reload",   fetchGraph],
          ].map(([Icon, title, onClick]) => (
            <button key={title} title={title} onClick={onClick} style={{
              width: 28, height: 28, border: "1px solid #E5E7EB", background: "#fff",
              borderRadius: 7, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", color: "#4B5563",
            }}>
              <Icon size={13} />
            </button>
          ))}
          {onClose && (
            <button onClick={onClose} title="Close" style={{
              width: 28, height: 28, border: "1px solid #FECACA", background: "#FEF2F2",
              borderRadius: 7, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", color: "#DC2626",
            }}>
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── Canvas row: graph + side panel sit side-by-side ─────────────── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* Graph area — shrinks when panel is open; ResizeObserver re-centers D3 */}
        <div ref={containerRef} style={{ flex: 1, position: "relative", overflow: "hidden" }}>

          {loading && (
            <div style={{
              position: "absolute", inset: 0, zIndex: 20,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: 12,
              background: "rgba(248,250,252,0.92)",
            }}>
              <div style={{
                width: 34, height: 34,
                border: "3px solid #E5E7EB", borderTopColor: "#6366F1",
                borderRadius: "50%", animation: "lgv-spin 0.8s linear infinite",
              }} />
              <div style={{ fontSize: 12.5, color: "#6B7280", fontWeight: 600 }}>
                Loading profile graph…
              </div>
              <style>{`@keyframes lgv-spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          )}

          {error && (
            <div style={{
              position: "absolute", inset: 0, zIndex: 20,
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: 10,
            }}>
              <span style={{ fontSize: 30 }}>⚠️</span>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#DC2626" }}>Failed to load</div>
              <div style={{ fontSize: 11.5, color: "#6B7280" }}>{error}</div>
              <button onClick={fetchGraph} style={{
                padding: "6px 16px", borderRadius: 8,
                border: "none", background: "#6366F1", color: "#fff",
                fontSize: 12, fontWeight: 700, cursor: "pointer",
              }}>Retry</button>
            </div>
          )}

          {/* SVG */}
          <svg ref={svgRef} style={{
            display: "block", width: "100%", height: "100%",
            background: "#FFFFFF",
            backgroundImage: "radial-gradient(#E5E7EB 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }} />

          {/* Tooltip */}
          <Tooltip tip={tooltip} />
        </div>

        {/* Node detail panel — opens on node click */}
        {selectedNode && (
          <NodeDetailPanel
            node={selectedNode}
            graphData={graphData}
            meta={meta}
            stageColor={stageColor}
            onClose={() => setSelectedNode(null)}
          />
        )}

        {/* History panel — always visible on the right */}
        <ContactHistoryPanel leadId={leadId} />
      </div>
    </div>
  );
}
