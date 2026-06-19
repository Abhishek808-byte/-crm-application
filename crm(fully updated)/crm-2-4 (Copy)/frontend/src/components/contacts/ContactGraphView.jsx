import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  MousePointer2,
  Search,
  X,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import { C, API_BASE } from "../../lib/constants";
import { stageGroup } from "../../lib/utils";

// ─── Graph Styling & Colors ──────────────────────────────────────────────────
const STAGE_COLORS = {
  crm: "#6366F1",
  icp: "#2563EB",
  qualification: "#0891B2",
  email_review: "#D97706",
  response: "#16A34A",
  demo: "#2563EB",
  won: "#15803D",
  disqualified: "#DC2626",
};

const STAGE_LABELS = {
  crm: "CRM Only",
  icp: "ICP Scored",
  qualification: "Qualification",
  email_review: "Email Review",
  response: "Response",
  demo: "Demo",
  won: "Won",
  disqualified: "Disqualified",
};

const AVATAR_PALETTE = [
  "#6366F1", "#2563EB", "#0891B2", "#D97706",
  "#16A34A", "#7C3AED", "#DB2777", "#EA580C",
];

function avatarColor(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length];
}

function nodeRadius(d) {
  if (d.id === "root" || d.type === "owner") return 34;
  if (d.type === "stage") {
    const extra = Math.min(10, (d.contactCount || 0) * 0.8);
    return 22 + extra;
  }
  return 16;
}

function nodeFill(d) {
  if (d.fillColor) return d.fillColor;
  if (d.type === "stage") {
    const key = d.id.replace("stage:", "");
    return STAGE_COLORS[key] || "#6366F1";
  }
  if (d.id === "root" || d.type === "owner") return "#1E3A8A";
  return avatarColor(d.fullName || d.label || "");
}

function labelOffset(d) {
  return nodeRadius(d) + 13;
}

// ─── Helper components ────────────────────────────────────────────────────────
function formatDetailValue(value) {
  if (value == null || value === "") return null;
  if (Array.isArray(value)) return value.length ? value.join(", ") : null;
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}

function DetailEntry({ label, value }) {
  const formatted = formatDetailValue(value);
  if (formatted == null) return null;

  const isEmail = label === "email" && String(value).includes("@");
  if (isEmail) {
    return (
      <div style={{ background: "#F9FAFB", padding: "10px 14px", borderRadius: 10, border: "1px solid #F3F4F6" }}>
        <div style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "#9CA3AF", letterSpacing: "0.05em", marginBottom: 2 }}>
          {label.replace(/_/g, " ")}
        </div>
        <a
          href={`mailto:${value}`}
          style={{ fontSize: "13px", fontWeight: 600, color: "#2563EB", textDecoration: "none", wordBreak: "break-all" }}
          onMouseEnter={e => e.currentTarget.style.textDecoration = "underline"}
          onMouseLeave={e => e.currentTarget.style.textDecoration = "none"}
        >
          {formatted}
        </a>
      </div>
    );
  }

  return (
    <div style={{ background: "#F9FAFB", padding: "10px 14px", borderRadius: 10, border: "1px solid #F3F4F6" }}>
      <div style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "#9CA3AF", letterSpacing: "0.05em", marginBottom: 2 }}>
        {label.replace(/_/g, " ")}
      </div>
      <div style={{ fontSize: "13px", fontWeight: 500, color: "#374151", wordBreak: "break-word", lineHeight: 1.4 }}>
        {formatted}
      </div>
    </div>
  );
}

function CollapsibleDetailGroup({ title, children, visible }) {
  const [open, setOpen] = useState(true);
  if (!visible) return null;

  return (
    <div style={{ border: "1px solid #DBEAFE", borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: "100%",
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "none",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "#2563EB", letterSpacing: "0.05em" }}>{title}</span>
        {open ? <ChevronUp size={14} style={{ color: "#2563EB" }} /> : <ChevronDown size={14} style={{ color: "#2563EB" }} />}
      </button>
      {open && (
        <div style={{ padding: "0 14px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
          {children}
        </div>
      )}
    </div>
  );
}

// ─── Pipeline Pagination Component ───────────────────────────────────────────
function PipelinePagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, rangeStart, rangeEnd, totalItems } = pagination;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        background: "rgba(255, 255, 255, 0.95)",
        border: "1px solid #E5E7EB",
        padding: "6px 12px",
        borderRadius: "20px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
        backdropFilter: "blur(4px)",
        fontSize: "12px",
        pointerEvents: "auto",
      }}
    >
      <button
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          border: "1px solid #E5E7EB",
          background: "#fff",
          padding: "3px 8px",
          borderRadius: "6px",
          cursor: page <= 0 ? "not-allowed" : "pointer",
          opacity: page <= 0 ? 0.4 : 1,
          fontWeight: 600,
          color: "#4B5563",
        }}
      >
        <ChevronLeft size={12} /> Prev
      </button>
      <span style={{ fontWeight: 600, color: "#1F2937" }}>
        Page {page + 1} / {totalPages}
        <span style={{ fontWeight: 500, color: "#6B7280", marginLeft: 4 }}>
          ({rangeStart}–{rangeEnd} of {totalItems})
        </span>
      </span>
      <button
        disabled={page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          border: "1px solid #E5E7EB",
          background: "#fff",
          padding: "3px 8px",
          borderRadius: "6px",
          cursor: page >= totalPages - 1 ? "not-allowed" : "pointer",
          opacity: page >= totalPages - 1 ? 0.4 : 1,
          fontWeight: 600,
          color: "#4B5563",
        }}
      >
        Next <ChevronRight size={12} />
      </button>
    </div>
  );
}

// ─── Main D3 Graph Component ─────────────────────────────────────────────────
export function ContactGraphView({ leads, initialLeadId, onClose }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const simulationRef = useRef(null);

  const [graphData, setGraphData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Graph state
  const [selectedNode, setSelectedNode] = useState(null);
  const [hoverTooltip, setHoverTooltip] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelExpanded, setPanelExpanded] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 800, height: 560 });
  const [layoutMode, setLayoutMode] = useState("force"); // "force" or "static"
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [highlightNodeId, setHighlightNodeId] = useState(null);

  // Filtering / pagination
  const [expandedBranchId, setExpandedBranchId] = useState(null);
  const [forceFullMap, setForceFullMap] = useState(false);
  const [contactPage, setContactPage] = useState(0);

  const CONTACTS_PER_PAGE = 15;

  // ── Fetch Graph Data ───────────────────────────────────────────────────────
  const fetchGraph = useCallback(() => {
    setLoading(true);
    fetch(`${API_BASE}/graph`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load graph data");
        return r.json();
      })
      .then((data) => {
        if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.links)) {
          throw new Error("Invalid graph data format");
        }
        setGraphData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchGraph();
  }, [fetchGraph]);

  // ── Handle Resize ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) {
        setDimensions({ width, height });
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // ── Auto-focus from props (e.g. click from RecordDetailView) ───────────────
  useEffect(() => {
    if (!graphData || !initialLeadId) return;

    const leadId = String(initialLeadId).startsWith("lead:") ? initialLeadId : `lead:${initialLeadId}`;
    const leadNode = graphData.nodes.find((n) => n.id === leadId);
    if (leadNode) {
      const stageId = leadNode.stageId;
      if (stageId) {
        setExpandedBranchId(stageId);
        const stageContacts = graphData.nodes
          .filter((n) => n.type === "crm_contact" && n.stageId === stageId)
          .sort((a, b) => (a.fullName || a.label || "").localeCompare(b.fullName || b.label || ""));
        const index = stageContacts.findIndex((c) => c.id === leadId);
        if (index >= 0) {
          setContactPage(Math.floor(index / CONTACTS_PER_PAGE));
        }
      }
      setSelectedNode(leadNode);
      setHighlightNodeId(leadId);
      setPanelOpen(true);
      setPanelExpanded(false);
    }
  }, [graphData, initialLeadId]);

  // ── Reset view modes ───────────────────────────────────────────────────────
  const goToOverview = useCallback(() => {
    setExpandedBranchId(null);
    setForceFullMap(false);
    setHighlightNodeId(null);
    setSelectedNode(null);
    setPanelOpen(false);
  }, []);

  // ── Filter pipeline graph data ─────────────────────────────────────────────
  const displayGraph = useMemo(() => {
    if (!graphData) return { nodes: [], links: [] };

    const allNodes = graphData.nodes || [];
    const allLinks = graphData.links || [];
    const root = allNodes.find((n) => n.id === "root");

    if (!expandedBranchId && !forceFullMap) {
      const stageNodes = allNodes.filter((n) => n.type === "stage");
      const nodes = root ? [root, ...stageNodes] : stageNodes;
      const ids = new Set(nodes.map((n) => n.id));
      const links = allLinks.filter((l) => ids.has(l.source) && ids.has(l.target));
      return { nodes, links, phase: "overview", pagination: null };
    }

    if (expandedBranchId && !forceFullMap) {
      const stage = allNodes.find((n) => n.id === expandedBranchId);
      const stageContacts = allNodes
        .filter((n) => n.type === "crm_contact" && n.stageId === expandedBranchId)
        .sort((a, b) => (a.fullName || a.label || "").localeCompare(b.fullName || b.label || ""));

      const totalItems = stageContacts.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / CONTACTS_PER_PAGE));
      const safePage = Math.min(Math.max(0, contactPage), totalPages - 1);
      const start = safePage * CONTACTS_PER_PAGE;
      const pageContacts = stageContacts.slice(start, start + CONTACTS_PER_PAGE);

      const nodes = [
        ...(root ? [root] : []),
        ...(stage ? [stage] : []),
        ...pageContacts,
      ];
      const ids = new Set(nodes.map((n) => n.id));
      const links = allLinks.filter((l) => ids.has(l.source) && ids.has(l.target));

      return {
        nodes,
        links,
        phase: "expanded",
        pagination: {
          page: safePage,
          totalPages,
          totalItems,
          rangeStart: totalItems ? start + 1 : 0,
          rangeEnd: Math.min(start + CONTACTS_PER_PAGE, totalItems),
        },
      };
    }

    return {
      nodes: allNodes.map((n) => ({ ...n })),
      links: allLinks.map((l) => ({ ...l })),
      phase: "full",
      pagination: null,
    };
  }, [graphData, expandedBranchId, forceFullMap, contactPage]);

  // ── Graph Help text ────────────────────────────────────────────────────────
  const helpText = useMemo(() => {
    if (forceFullMap) return "Full map showing all stages and contacts. Click Keehoo CRM in center to return.";
    if (expandedBranchId) {
      const stage = graphData?.nodes?.find((n) => n.id === expandedBranchId);
      return `Showing ${stage?.label || "stage"} contacts. Click a contact for details or Keehoo CRM to go back.`;
    }
    return "Click a stage node to expand its contacts.";
  }, [expandedBranchId, forceFullMap, graphData]);

  // ── Search visible nodes ───────────────────────────────────────────────────
  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || !graphData) return [];
    const q = searchQuery.toLowerCase().trim();
    return graphData.nodes
      .filter((n) => n.id !== "root")
      .filter((n) => {
        const hay = [
          n.fullName,
          n.label,
          n.details?.account,
          n.details?.title,
          n.details?.email,
          n.details?.industry,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 10);
  }, [searchQuery, graphData]);

  const selectSearchHit = useCallback((hit) => {
    setSearchQuery("");
    setSearchFocused(false);

    if (hit.type === "stage") {
      setExpandedBranchId(hit.id);
      setForceFullMap(false);
      setSelectedNode(hit);
      setHighlightNodeId(hit.id);
      setPanelOpen(true);
      setPanelExpanded(false);
    } else if (hit.type === "crm_contact") {
      const stageId = hit.stageId;
      setExpandedBranchId(stageId);
      setForceFullMap(false);

      if (graphData && stageId) {
        const stageContacts = graphData.nodes
          .filter((n) => n.type === "crm_contact" && n.stageId === stageId)
          .sort((a, b) => (a.fullName || a.label || "").localeCompare(b.fullName || b.label || ""));
        const index = stageContacts.findIndex((c) => c.id === hit.id);
        if (index >= 0) {
          setContactPage(Math.floor(index / CONTACTS_PER_PAGE));
        }
      }

      setSelectedNode(hit);
      setHighlightNodeId(hit.id);
      setPanelOpen(true);
      setPanelExpanded(false);
    }
  }, [graphData]);

  // ── Layout helpers ──────────────────────────────────────────────────────────
  const applyStaticClusterLayout = useCallback((nodes, width, height) => {
    const cx = width / 2;
    const cy = height / 2;
    const root = nodes.find((n) => n.id === "root");
    const stages = nodes.filter((n) => n.type === "stage");
    const contacts = nodes.filter((n) => n.type === "crm_contact");
    const base = Math.min(width, height);

    if (root) {
      root.x = cx;
      root.y = cy;
      root.fx = cx;
      root.fy = cy;
    }

    const stageRadius = base * 0.28;
    stages.forEach((s, i) => {
      const angle = (2 * Math.PI * i) / stages.length - Math.PI / 2;
      s.x = cx + Math.cos(angle) * stageRadius;
      s.y = cy + Math.sin(angle) * stageRadius;
      s.fx = s.x;
      s.fy = s.y;
    });

    const contactsByStage = {};
    contacts.forEach((c) => {
      contactsByStage[c.stageId] = contactsByStage[c.stageId] || [];
      contactsByStage[c.stageId].push(c);
    });

    Object.entries(contactsByStage).forEach(([stageId, list]) => {
      const stageNode = stages.find((s) => s.id === stageId) || root;
      if (!stageNode) return;

      const count = list.length;
      const ringRadius = 78 + Math.min(30, count * 1.5);
      const isDouble = count > 10;

      if (isDouble) {
        const innerCount = Math.ceil(count / 2);
        const innerR = 70;
        const outerR = 115;

        list.forEach((c, idx) => {
          const isOuter = idx >= innerCount;
          const r = isOuter ? outerR : innerR;
          const rIndex = isOuter ? idx - innerCount : idx;
          const rSize = isOuter ? count - innerCount : innerCount;
          const angle = (2 * Math.PI * rIndex) / rSize - Math.PI / 2;

          c.x = stageNode.x + Math.cos(angle) * r;
          c.y = stageNode.y + Math.sin(angle) * r;
          c.fx = c.x;
          c.fy = c.y;
        });
      } else {
        list.forEach((c, idx) => {
          const angle = (2 * Math.PI * idx) / count - Math.PI / 2;
          c.x = stageNode.x + Math.cos(angle) * ringRadius;
          c.y = stageNode.y + Math.sin(angle) * ringRadius;
          c.fx = c.x;
          c.fy = c.y;
        });
      }
    });
  }, []);

  // Curved bezier path for links
  const linkPath = (d) => {
    if (d.source.x == null || d.target.x == null) return "";
    const mx = (d.source.x + d.target.x) / 2;
    const my = (d.source.y + d.target.y) / 2;
    const dx = d.target.x - d.source.x;
    const dy = d.target.y - d.source.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const offset = len * 0.08;
    const cpx = mx - (dy / len) * offset;
    const cpy = my + (dx / len) * offset;
    return `M${d.source.x},${d.source.y} Q${cpx},${cpy} ${d.target.x},${d.target.y}`;
  };

  const drawLinksAndNodes = useCallback((link, node) => {
    link.attr("d", linkPath);
    node.attr("transform", (d) => `translate(${d.x},${d.y})`);
  }, []);

  const fitGraphToView = useCallback((svg, zoom, nodes, width, height, padding = 48) => {
    const positioned = nodes.filter((n) => n.x != null && n.y != null);
    if (!positioned.length) return;

    const xs = positioned.map((n) => n.x);
    const ys = positioned.map((n) => n.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const graphW = Math.max(maxX - minX, 1);
    const graphH = Math.max(maxY - minY, 1);

    const scale = Math.min(
      (width - padding * 2) / graphW,
      (height - padding * 2) / graphH,
      1.5
    );

    const tcx = (minX + maxX) / 2;
    const tcy = (minY + maxY) / 2;

    const transform = d3.zoomIdentity
      .translate(width / 2, height / 2)
      .scale(scale)
      .translate(-tcx, -tcy);

    svg.transition().duration(400).call(zoom.transform, transform);
  }, []);

  // ── Render and Animate D3 simulation ──────────────────────────────────────
  useEffect(() => {
    if (!graphData || !svgRef.current || dimensions.width < 1) return;

    const { width, height } = dimensions;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const gRoot = svg.append("g").attr("class", "graph-root");
    const zoom = d3
      .zoom()
      .scaleExtent([0.25, 3.5])
      .on("zoom", (event) => {
        gRoot.attr("transform", event.transform);
      });
    svg.call(zoom);
    svg.call(zoom.transform, d3.zoomIdentity);

    // Inject SVG styles
    svg.append("style").text(`
      .graph-link {
        stroke: #818CF8;
        stroke-opacity: 0.35;
        fill: none;
      }
      .graph-node-name {
        fill: #E8EDFF;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 10.5px;
        font-weight: 600;
        pointer-events: none;
        paint-order: stroke fill;
        stroke: rgba(8,15,32,0.9);
        stroke-width: 4px;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .graph-node-sublabel {
        fill: #94A3B8;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 9px;
        font-weight: 500;
        pointer-events: none;
        paint-order: stroke fill;
        stroke: rgba(8,15,32,0.8);
        stroke-width: 3px;
      }
    `);

    const linkGroup = gRoot.append("g").attr("class", "links");
    const nodeGroup = gRoot.append("g").attr("class", "nodes");

    const nodes = displayGraph.nodes.map((n) => ({ ...n }));
    const rawLinks = displayGraph.links.map((l) => ({ ...l }));

    const byId = new Map(nodes.map((n) => [n.id, n]));
    const resolvedLinks = rawLinks
      .map((l) => ({
        ...l,
        source: byId.get(typeof l.source === "object" ? l.source.id : l.source),
        target: byId.get(typeof l.target === "object" ? l.target.id : l.target),
      }))
      .filter((l) => l.source && l.target);

    // Curved bezier paths for links
    const link = linkGroup
      .selectAll("path")
      .data(resolvedLinks)
      .join("path")
      .attr("class", "graph-link")
      .attr("stroke-opacity", (d) => (d.tier === 1 ? 0.5 : 0.2))
      .attr("stroke-width", (d) => (d.tier === 1 ? 1.75 : 1.1));

    // Node groups
    const node = nodeGroup
      .selectAll("g")
      .data(nodes)
      .join("g")
      .attr("class", "graph-node")
      .style("cursor", "pointer");

    // Selected outer halo ring
    node
      .filter((d) => d.id === highlightNodeId)
      .append("circle")
      .attr("r", (d) => nodeRadius(d) + 6)
      .attr("fill", "none")
      .attr("stroke", (d) => nodeFill(d))
      .attr("stroke-width", 2.5)
      .attr("opacity", 0.45);

    // Selected inner white ring
    node
      .filter((d) => d.id === highlightNodeId)
      .append("circle")
      .attr("r", (d) => nodeRadius(d) + 2)
      .attr("fill", "none")
      .attr("stroke", "#FFFFFF")
      .attr("stroke-width", 3);

    // Main circle
    node
      .append("circle")
      .attr("r", nodeRadius)
      .attr("fill", nodeFill)
      .attr("stroke", (d) => (d.id === highlightNodeId ? "#FFFFFF" : "rgba(255,255,255,0.18)"))
      .attr("stroke-width", (d) => (d.id === highlightNodeId ? 2.5 : d.id === "root" ? 2.5 : 1.5))
      .style("filter", (d) =>
        d.id === "root"
          ? "drop-shadow(0 4px 20px rgba(37,99,235,0.65)) drop-shadow(0 0 40px rgba(37,99,235,0.22))"
          : d.type === "stage"
          ? `drop-shadow(0 3px 12px ${nodeFill(d)}80)`
          : "none"
      );

    // Tiny center dot for contact nodes
    node
      .filter((d) => d.type === "crm_contact")
      .append("circle")
      .attr("r", 3.5)
      .attr("fill", "#fff")
      .attr("opacity", 0.5);

    // Label
    node
      .append("text")
      .attr("class", "graph-node-name")
      .attr("text-anchor", "middle")
      .attr("x", 0)
      .attr("y", (d) => labelOffset(d) + 1)
      .text((d) => d.label);

    // Sublabel (contact count for stage / root)
    node
      .filter((d) => d.type === "stage" || d.id === "root")
      .append("text")
      .attr("class", "graph-node-sublabel")
      .attr("text-anchor", "middle")
      .attr("x", 0)
      .attr("y", (d) => labelOffset(d) + 14)
      .text((d) => `${d.contactCount || 0} leads`);

    // Hover interactions
    node
      .on("mouseenter", (event, d) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();

        d3.select(event.currentTarget).raise();
        d3.select(event.currentTarget)
          .select("circle")
          .transition().duration(140)
          .attr("stroke", "#2563EB")
          .attr("stroke-width", 2.5)
          .style("filter", "drop-shadow(0 6px 14px rgba(37,99,235,0.28))");

        d3.select(event.currentTarget)
          .transition().duration(140)
          .attr("transform", `translate(${d.x},${d.y}) scale(1.12)`);

        const name = d.fullName || d.label;
        const sub =
          d.type === "stage"
            ? "Pipeline Stage"
            : d.id === "root"
            ? "CRM Root"
            : d.details?.title || "Contact";
        setHoverTooltip({
          x: event.clientX - rect.left + 16,
          y: event.clientY - rect.top - 12,
          name,
          sub,
          color: nodeFill(d),
        });
      })
      .on("mousemove", (event) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        setHoverTooltip((prev) =>
          prev
            ? { ...prev, x: event.clientX - rect.left + 16, y: event.clientY - rect.top - 12 }
            : null
        );
      })
      .on("mouseleave", (event, d) => {
        d3.select(event.currentTarget)
          .select("circle")
          .transition().duration(140)
          .attr("stroke", d.id === highlightNodeId ? "#FFFFFF" : "rgba(255,255,255,0.18)")
          .attr("stroke-width", d.id === highlightNodeId ? 2.5 : d.id === "root" ? 2.5 : 1.5)
          .style("filter",
            d.id === "root"
              ? "drop-shadow(0 4px 20px rgba(37,99,235,0.65)) drop-shadow(0 0 40px rgba(37,99,235,0.22))"
              : d.type === "stage"
              ? `drop-shadow(0 3px 12px ${nodeFill(d)}80)`
              : "none"
          );

        d3.select(event.currentTarget)
          .transition().duration(140)
          .attr("transform", `translate(${d.x},${d.y}) scale(1)`);

        setHoverTooltip(null);
      });

    // Click handler
    node.on("click", (event, d) => {
      event.stopPropagation();
      setHighlightNodeId(d.id);

      if (d.id === "root") {
        goToOverview();
        return;
      }

      if (d.type === "stage") {
        setExpandedBranchId(d.id);
        setContactPage(0);
        setSelectedNode(d);
        setPanelOpen(true);
        setPanelExpanded(false);
      } else {
        setSelectedNode(d);
        setPanelOpen(true);
        setPanelExpanded(false);
      }
    });

    svg.on("click", () => {
      setHighlightNodeId(null);
      setHoverTooltip(null);
    });

    // Static layout mode
    if (layoutMode === "static") {
      applyStaticClusterLayout(nodes, width, height);
      drawLinksAndNodes(link, node, resolvedLinks);
      requestAnimationFrame(() => fitGraphToView(svg, zoom, nodes, width, height));
      return;
    }

    // Force simulation
    const simulation = d3
      .forceSimulation(nodes)
      .alphaDecay(0.02)
      .velocityDecay(0.45)
      .force(
        "link",
        d3
          .forceLink(resolvedLinks)
          .id((d) => d.id)
          .distance((l) => (l.tier === 1 ? 120 : 72))
          .strength((l) => (l.tier === 1 ? 0.9 : 0.4))
      )
      .force("charge", d3.forceManyBody().strength(-400))
      .force("center", d3.forceCenter(width / 2, height / 2).strength(0.05))
      .force(
        "collision",
        d3.forceCollide().radius((d) => nodeRadius(d) + 20)
      );

    simulation.on("tick", () => {
      drawLinksAndNodes(link, node, resolvedLinks);
    });

    let fitted = false;
    simulation.on("end", () => {
      if (!fitted) {
        fitted = true;
        fitGraphToView(svg, zoom, nodes, width, height);
      }
    });

    simulationRef.current = simulation;

    const handleZoomIn = () => svg.transition().duration(200).call(zoom.scaleBy, 1.3);
    const handleZoomOut = () => svg.transition().duration(200).call(zoom.scaleBy, 0.7);
    const handleZoomReset = () => svg.transition().duration(300).call(zoom.transform, d3.zoomIdentity);

    d3.select("#btn-zoom-in").on("click", handleZoomIn);
    d3.select("#btn-zoom-out").on("click", handleZoomOut);
    d3.select("#btn-zoom-reset").on("click", handleZoomReset);

    return () => {
      simulation.stop();
    };
  }, [displayGraph, dimensions, layoutMode, highlightNodeId, applyStaticClusterLayout, drawLinksAndNodes, fitGraphToView, goToOverview]);

  // ── Details panel content ──────────────────────────────────────────────────
  const selectedDetails = useMemo(() => {
    if (!selectedNode) return null;
    const details = selectedNode.details || {};

    if (selectedNode.type === "crm_contact") {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: STAGE_COLORS[selectedNode.stageId?.replace("stage:", "")] || "#2563EB",
                background: `${STAGE_COLORS[selectedNode.stageId?.replace("stage:", "")] || "#2563EB"}15`,
                padding: "4px 12px",
                borderRadius: "20px",
                border: `1px solid ${STAGE_COLORS[selectedNode.stageId?.replace("stage:", "")] || "#2563EB"}30`,
              }}
            >
              {STAGE_LABELS[selectedNode.stageId?.replace("stage:", "")] || "CRM Contact"}
            </span>
          </div>

          <DetailEntry label="account" value={details.account} />
          <DetailEntry label="title" value={details.title} />

          <CollapsibleDetailGroup title="Contact Info" visible={Boolean(details.email || details.phone)}>
            <DetailEntry label="email" value={details.email} />
            <DetailEntry label="phone" value={details.phone} />
          </CollapsibleDetailGroup>

          <DetailEntry label="industry" value={details.industry} />
          {details.score !== undefined && <DetailEntry label="icp_score" value={`${details.score}%`} />}
        </div>
      );
    }

    if (selectedNode.type === "stage") {
      const stageKey = selectedNode.id.replace("stage:", "");
      const totalDeal = details.total_deal_value;

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: STAGE_COLORS[stageKey] || "#2563EB",
                background: `${STAGE_COLORS[stageKey] || "#2563EB"}15`,
                padding: "4px 12px",
                borderRadius: "20px",
                border: `1px solid ${STAGE_COLORS[stageKey] || "#2563EB"}30`,
              }}
            >
              Pipeline Stage
            </span>
          </div>

          <DetailEntry label="contacts_in_stage" value={selectedNode.contactCount} />
          {totalDeal && <DetailEntry label="total_deal_value" value={totalDeal} />}
        </div>
      );
    }

    return <DetailEntry label="description" value="Revyn Enterprise root registry" />;
  }, [selectedNode]);

  return (
    <div style={{ display: "flex", height: "100%", position: "relative", fontFamily: "'Inter', sans-serif" }}>
      {/* ── Main Canvas Grid ── */}
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: panelOpen ? "1fr min(460px, 40%)" : "1fr",
          height: "100%",
          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          background: "#080F1E",
          overflow: "hidden",
        }}
      >
        {/* Left: Graph canvas */}
        <div ref={containerRef} style={{ position: "relative", height: "100%", overflow: "hidden" }}>
          {/* Top overlays */}
          <div
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxWidth: "80%",
              pointerEvents: "none",
            }}
          >
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", pointerEvents: "auto" }}>
              {(expandedBranchId || forceFullMap) && (
                <button
                  onClick={goToOverview}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 14px",
                    borderRadius: 10,
                    border: "1px solid #2563EB",
                    background: "#2563EB",
                    color: "#fff",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
                    transition: "all 0.15s",
                  }}
                >
                  <ArrowLeft size={14} /> Back to Overview
                </button>
              )}

              {!forceFullMap && (
                <button
                  onClick={() => {
                    setForceFullMap(true);
                    setExpandedBranchId(null);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 14px",
                    borderRadius: 10,
                    border: "1px solid #E5E7EB",
                    background: "#fff",
                    color: "#374151",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.color = "#2563EB"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB"; e.currentTarget.style.color = "#374151"; }}
                >
                  <Activity size={14} /> View Full Network
                </button>
              )}

              <button
                onClick={() => setLayoutMode(layoutMode === "force" ? "static" : "force")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 14px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  background: "#fff",
                  color: "#374151",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                  transition: "all 0.15s",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.color = "#2563EB"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB"; e.currentTarget.style.color = "#374151"; }}
              >
                <SlidersHorizontal size={14} /> Layout: {layoutMode === "force" ? "Force organic" : "Radial clustered"}
              </button>
            </div>

            <div
              style={{
                background: "rgba(8,15,32,0.72)",
                border: "1px solid rgba(255,255,255,0.10)",
                padding: "6px 12px",
                borderRadius: 8,
                fontSize: 11.5,
                color: "#94A3B8",
                boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
                backdropFilter: "blur(10px)",
              }}
            >
              💡 {helpText}
            </div>
          </div>

          {/* Search */}
          <div
            style={{
              position: "absolute",
              top: 14,
              right: 14,
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              width: "280px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                width: "100%",
                background: "#fff",
                border: searchFocused ? "2px solid #2563EB" : "1.5px solid #E5E7EB",
                borderRadius: "12px",
                padding: "6px 12px",
                boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
                transition: "all 0.15s",
              }}
            >
              <Search size={15} style={{ color: "#9CA3AF", flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Search stages or leads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                style={{
                  border: "none",
                  outline: "none",
                  fontSize: "12.5px",
                  width: "100%",
                  color: "#1F2937",
                  fontFamily: "inherit",
                }}
              />
              {searchQuery && (
                <X
                  size={14}
                  style={{ color: "#9CA3AF", cursor: "pointer", flexShrink: 0 }}
                  onClick={() => setSearchQuery("")}
                />
              )}
            </div>

            {searchFocused && searchResults.length > 0 && (
              <div
                style={{
                  width: "100%",
                  background: "#fff",
                  border: "1px solid #E5E7EB",
                  borderRadius: "12px",
                  marginTop: 6,
                  boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  zIndex: 30,
                }}
              >
                {searchResults.map((hit) => (
                  <div
                    key={hit.id}
                    onMouseDown={() => selectSearchHit(hit)}
                    style={{
                      padding: "10px 14px",
                      borderBottom: "1px solid #F3F4F6",
                      cursor: "pointer",
                      fontSize: "12.5px",
                      transition: "background 0.1s",
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "#F8FAFC"}
                    onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontWeight: 700, color: "#1F2937" }}>{hit.fullName || hit.label}</span>
                      <span
                        style={{
                          fontSize: "9.5px",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: hit.type === "stage" ? "#EEF2FF" : "#EFF6FF",
                          color: hit.type === "stage" ? "#4F46E5" : "#2563EB",
                        }}
                      >
                        {hit.type === "stage" ? "Stage" : "Lead"}
                      </span>
                    </div>
                    {hit.details?.account && (
                      <span style={{ fontSize: "11px", color: "#6B7280" }}>
                        {hit.details.title} &middot; {hit.details.account}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SVG canvas */}
          <svg
            ref={svgRef}
            style={{
              display: "block",
              width: "100%",
              height: "100%",
              backgroundColor: "#080F1E",
              backgroundImage: [
                "radial-gradient(ellipse 75% 55% at 20% 15%, rgba(37,99,235,0.10) 0%, transparent 65%)",
                "radial-gradient(ellipse 65% 55% at 85% 85%, rgba(124,58,237,0.08) 0%, transparent 60%)",
                "radial-gradient(ellipse 50% 40% at 50% 50%, rgba(14,165,233,0.05) 0%, transparent 70%)",
                "radial-gradient(rgba(99,102,241,0.15) 1px, transparent 1px)",
              ].join(", "),
              backgroundSize: "100% 100%, 100% 100%, 100% 100%, 26px 26px",
            }}
          />

          {/* Zoom toolbar */}
          <div
            style={{
              position: "absolute",
              bottom: 16,
              left: 16,
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              gap: 4,
              background: "#fff",
              border: "1px solid #E5E7EB",
              borderRadius: "10px",
              padding: "4px",
              boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
            }}
          >
            {[
              { id: "btn-zoom-in", icon: <ZoomIn size={15} />, title: "Zoom In" },
              { id: "btn-zoom-out", icon: <ZoomOut size={15} />, title: "Zoom Out" },
            ].map(({ id, icon, title }) => (
              <button
                key={id}
                id={id}
                title={title}
                style={{
                  width: 28, height: 28, borderRadius: 6,
                  border: "none", background: "none",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", color: "#6B7280",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#F1F5F9"; e.currentTarget.style.color = "#2563EB"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#6B7280"; }}
              >
                {icon}
              </button>
            ))}
            <div style={{ width: 1, height: 18, background: "#E5E7EB", margin: "0 2px" }} />
            <button
              id="btn-zoom-reset"
              title="Reset View"
              style={{
                padding: "0 10px", height: 28, borderRadius: 6,
                border: "none", background: "none",
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", color: "#6B7280",
                fontSize: "11px", fontWeight: 600, fontFamily: "inherit",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#F1F5F9"; e.currentTarget.style.color = "#2563EB"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#6B7280"; }}
            >
              Reset
            </button>
          </div>

          {/* Pagination */}
          {displayGraph.pagination && (
            <div
              style={{
                position: "absolute",
                bottom: 16,
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 10,
                pointerEvents: "none",
              }}
            >
              <PipelinePagination
                pagination={displayGraph.pagination}
                onPageChange={(page) => setContactPage(page)}
              />
            </div>
          )}
        </div>

        {/* Right panel: Node details */}
        {panelOpen && (
          <div
            style={{
              background: "#fff",
              borderLeft: "1px solid #E5E7EB",
              display: "flex",
              flexDirection: "column",
              height: "100%",
              boxShadow: "-4px 0 24px rgba(0,0,0,0.04)",
              zIndex: 15,
            }}
          >
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "14px 20px", borderBottom: "1px solid #F1F5F9",
            }}>
              <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "#9CA3AF", letterSpacing: "0.06em" }}>
                Lead Details
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <button
                  onClick={() => setPanelExpanded(!panelExpanded)}
                  style={{
                    width: 30, height: 30, borderRadius: 6,
                    border: "none", background: "none", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#9CA3AF",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#F1F5F9"; e.currentTarget.style.color = "#374151"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#9CA3AF"; }}
                >
                  <Maximize2 size={14} />
                </button>
                <button
                  onClick={() => setPanelOpen(false)}
                  style={{
                    width: 30, height: 30, borderRadius: 6,
                    border: "none", background: "none", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#9CA3AF",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#F1F5F9"; e.currentTarget.style.color = "#374151"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#9CA3AF"; }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "24px 20px" }}>
              {selectedNode ? (
                <>
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#111827", letterSpacing: "-.02em", margin: "0 0 4px 0", lineHeight: 1.25 }}>
                    {selectedNode.fullName || selectedNode.label}
                  </h3>
                  {selectedNode.details?.title && (
                    <p style={{ fontSize: "13.5px", color: "#6B7280", fontWeight: 500, margin: "0 0 20px 0" }}>
                      {selectedNode.details.title}
                    </p>
                  )}
                  {selectedDetails}
                </>
              ) : (
                <div style={{
                  display: "flex", flexDirection: "column", alignItems: "center",
                  justifyContent: "center", height: "100%", opacity: 0.5, color: "#6B7280", gap: 10,
                }}>
                  <MousePointer2 size={24} />
                  <span style={{ fontSize: "12px", fontWeight: 600 }}>Click any node for details.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tooltip */}
      {hoverTooltip && (
        <div
          style={{
            position: "absolute",
            left: hoverTooltip.x,
            top: hoverTooltip.y,
            background: "#FFFFFF",
            color: "#111827",
            padding: "8px 12px",
            borderRadius: "10px",
            fontSize: "11.5px",
            border: "1px solid #E5E7EB",
            boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
            zIndex: 100,
            pointerEvents: "none",
            display: "flex",
            flexDirection: "column",
            gap: 2,
            maxWidth: "220px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{
              width: 8, height: 8, borderRadius: "50%",
              background: hoverTooltip.color || "#2563EB",
              flexShrink: 0,
            }} />
            <span style={{ fontWeight: 700 }}>{hoverTooltip.name}</span>
          </div>
          <span style={{ fontSize: "10px", color: "#6B7280", paddingLeft: 14 }}>{hoverTooltip.sub}</span>
        </div>
      )}
    </div>
  );
}
