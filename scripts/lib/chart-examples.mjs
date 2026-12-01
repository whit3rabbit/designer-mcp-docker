/**
 * chart-examples.mjs — Catalog of live interactive chart examples & offline docs
 * across the vendored bundles (Chart.js, Apache ECharts, ApexCharts, D3.js, Tabulator).
 *
 * Shared by /components/charts (cdn-ui.mjs) and MCP design_resolve (mcp-runtime.mjs).
 */

export const CHART_LIBRARIES = [
  {
    id: "chartjs",
    name: "Chart.js",
    pkg: "chart.js",
    summary: "HTML5 Canvas charting with 8 built-in chart types (line, bar, doughnut, pie, polarArea, radar, scatter, bubble) plus mixed datasets.",
    initPattern: "new Chart(canvasEl, { type, data: { labels, datasets }, options })",
    allTypes: ["line", "bar", "doughnut", "pie", "polarArea", "radar", "scatter", "bubble", "mixed"],
    docTips: [
      "Always set responsive: true and maintainAspectRatio: false inside a sized wrapper div.",
      "Canvas does not resolve CSS light-dark() strings — pass resolved rgb() colors to scales.*.ticks.color, scales.*.grid.color, and plugins.legend.labels.color.",
      "For mixed charts, omit top-level type or set type: 'bar' and override type: 'line' per dataset with order to control z-stacking."
    ],
  },
  {
    id: "echarts",
    name: "Apache ECharts",
    pkg: "echarts",
    summary: "Canvas/SVG visualization engine supporting cartesian, polar, radial, hierarchical, statistical, and financial series.",
    initPattern: "const ec = echarts.init(domEl); ec.setOption({ tooltip, legend, xAxis, yAxis, series })",
    allTypes: ["bar", "line", "pie", "scatter", "radar", "heatmap", "funnel", "gauge", "treemap", "sunburst", "candlestick", "boxplot"],
    docTips: [
      "Call ec.resize() on window resize and whenever a hidden container becomes visible.",
      "Style dark/light themes via tooltip.backgroundColor, axisLabel.color, splitLine.lineStyle.color, and legend.textStyle.color.",
      "Use series[].type to mix bar, line, scatter, or candlestick on the same cartesian grid."
    ],
  },
  {
    id: "apexcharts",
    name: "ApexCharts",
    pkg: "apexcharts",
    summary: "Config-as-JSON SVG charting library with built-in animations, annotations, and dashboard presets.",
    initPattern: "new ApexCharts(domEl, { chart: { type, height, foreColor }, theme: { mode }, series, xaxis }).render()",
    allTypes: ["area", "line", "bar", "donut", "pie", "polarArea", "radialBar", "radar", "scatter", "bubble", "heatmap", "treemap", "candlestick", "boxPlot", "rangeArea"],
    docTips: [
      "Set theme: { mode: 'dark' | 'light' } and chart: { background: 'transparent', foreColor: theme.muted } for automatic dark mode.",
      "Use plotOptions.bar.borderRadiusApplication = 'end' and borderRadiusWhenStacked = 'all' for crisp rounded bars.",
      "Destroy and re-render instances on theme switch so SVG radialBar, donut, and heatmap labels update."
    ],
  },
  {
    id: "d3",
    name: "D3.js",
    pkg: "d3",
    summary: "Low-level SVG & data-driven DOM primitives: scales, axes, shapes (line/area/arc), bins/histograms, and hierarchy/treemap layouts.",
    initPattern: "const svg = d3.select(domEl).append('svg').attr('viewBox', '0 0 w h'); ...",
    allTypes: ["bar", "stacked-bar", "line-area", "donut-arc", "scatter-plot", "histogram", "heatmap", "treemap"],
    docTips: [
      "Use viewBox instead of fixed width/height so SVG charts scale cleanly in responsive dashboard cards.",
      "Explicitly style axis text (.selectAll('text').attr('fill', theme.muted)) and domain/ticks (.selectAll('path,line').attr('stroke', theme.line)).",
      "Use d3.bin() for histograms, d3.stack() for stacked bars, and d3.treemap() with d3.hierarchy() for hierarchical areas."
    ],
  },
  {
    id: "tabulator",
    name: "Tabulator",
    pkg: "tabulator-tables",
    summary: "Interactive data grid with client/server sorting, header filters, pagination, row grouping, tree data, cell editors, and built-in formatters.",
    initPattern: "new Tabulator(domEl, { data, layout: 'fitColumns', columns: [...] })",
    allTypes: ["sortable-grid", "kpi-table", "grouped-calc", "tree-data", "editable-grid"],
    docTips: [
      "Use layout: 'fitColumns' so columns fill the card width without horizontal overflow.",
      "Built-in formatters include progress, star, tickCross, money, color, and link; built-in editors include input, number, list, star, date, and tickCross.",
      "Enable groupBy + bottomCalc ('sum' | 'avg' | 'max') for summary rows, or dataTree: true for nested expandable hierarchies."
    ],
  },
];

export const CHART_CATEGORIES = [
  { id: "trend", label: "Trend" },
  { id: "comparison", label: "Comparison" },
  { id: "composition", label: "Composition" },
  { id: "distribution", label: "Distribution" },
  { id: "kpi", label: "KPI & Gauge" },
  { id: "profile", label: "Multi-Axis" },
  { id: "table", label: "Data Grid" },
];

export const CHART_EXAMPLES = [
  // ── Chart.js (9 types: line/area, bar, doughnut, pie, polarArea, radar, scatter, bubble, mixed) ──
  {
    id: "chartjs:area-line",
    lib: "chartjs",
    slug: "area-line",
    chartType: "line",
    title: "Area & Line Series",
    category: "trend",
    domId: "viz-chartjs",
    description: "Dual-series smooth area and line trend with translucent gradient fills.",
    docNote: "type: 'line' with fill: true and tension: 0.35 for smooth cubic interpolation.",
    initJs: `new Chart(el, {
  type: 'line',
  data: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
    datasets: [
      { label: 'Design Systems', data: [420, 680, 910, 1180, 1420, 1540, 1747], borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,0.18)', fill: true, tension: 0.35, pointRadius: 3 },
      { label: 'Live Components', data: [120, 340, 560, 890, 1210, 1490, 1620], borderColor: '#14b8a6', backgroundColor: 'rgba(20,184,166,0.14)', fill: true, tension: 0.35, pointRadius: 3 }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: theme.fg } } },
    scales: {
      x: { ticks: { color: theme.muted }, grid: { color: theme.line } },
      y: { ticks: { color: theme.muted }, grid: { color: theme.line } }
    }
  }
});`,
  },
  {
    id: "chartjs:grouped-bar",
    lib: "chartjs",
    slug: "grouped-bar",
    chartType: "bar",
    title: "Grouped Rounded Bar",
    category: "comparison",
    domId: "viz-chartjs-grouped-bar",
    description: "Compare actual vs target values across quarters with rounded top caps.",
    docNote: "type: 'bar' with borderRadius: 6 and borderSkipped: false.",
    initJs: `new Chart(el, {
  type: 'bar',
  data: {
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    datasets: [
      { label: 'Actual', data: [64, 82, 91, 108], backgroundColor: '#2A85FF', borderRadius: 6, borderSkipped: false },
      { label: 'Target', data: [60, 75, 85, 100], backgroundColor: '#10B981', borderRadius: 6, borderSkipped: false }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: theme.fg } } },
    scales: {
      x: { ticks: { color: theme.muted }, grid: { display: false } },
      y: { ticks: { color: theme.muted }, grid: { color: theme.line } }
    }
  }
});`,
  },
  {
    id: "chartjs:mixed",
    lib: "chartjs",
    slug: "mixed",
    chartType: "mixed",
    title: "Mixed Bar & Line Combo",
    category: "comparison",
    domId: "viz-chartjs-mixed",
    description: "Combine bar volume and line trend on one shared cartesian grid.",
    docNote: "Set per-dataset type: 'line' with order: 0 (drawn on top) and bar order: 1.",
    initJs: `new Chart(el, {
  type: 'bar',
  data: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      { label: 'Signups', data: [42, 58, 65, 81, 94, 112], backgroundColor: 'rgba(42,133,255,0.65)', borderRadius: 6, order: 1 },
      { label: 'Conversion %', type: 'line', data: [28, 34, 39, 45, 52, 61], borderColor: '#FBC13E', backgroundColor: '#FBC13E', tension: 0.35, order: 0 }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: theme.fg } } },
    scales: {
      x: { ticks: { color: theme.muted }, grid: { color: theme.line } },
      y: { ticks: { color: theme.muted }, grid: { color: theme.line } }
    }
  }
});`,
  },
  {
    id: "chartjs:doughnut",
    lib: "chartjs",
    slug: "doughnut",
    chartType: "doughnut",
    title: "Category Doughnut",
    category: "composition",
    domId: "viz-chartjs-doughnut",
    description: "Proportional breakdown with 66% cutout and interactive hover offset.",
    docNote: "type: 'doughnut' with cutout: '66%' and hoverOffset: 8.",
    initJs: `new Chart(el, {
  type: 'doughnut',
  data: {
    labels: ['React', 'HTML/Tailwind', 'Vue', 'Web Components'],
    datasets: [{
      data: [54, 26, 12, 8],
      backgroundColor: ['#2A85FF', '#10B981', '#8C62FF', '#FBC13E'],
      borderColor: theme.panel,
      borderWidth: 2,
      hoverOffset: 8
    }]
  },
  options: {
    responsive: true, maintainAspectRatio: false, cutout: '66%',
    plugins: { legend: { position: 'bottom', labels: { color: theme.fg, padding: 14, usePointStyle: true } } }
  }
});`,
  },
  {
    id: "chartjs:pie",
    lib: "chartjs",
    slug: "pie",
    chartType: "pie",
    title: "Share Pie Chart",
    category: "composition",
    domId: "viz-chartjs-pie",
    description: "Classic pie distribution with crisp theme-matched slice borders.",
    docNote: "type: 'pie' with borderColor: theme.panel for clean slice separation.",
    initJs: `new Chart(el, {
  type: 'pie',
  data: {
    labels: ['Desktop', 'Mobile', 'Tablet', 'Other'],
    datasets: [{
      data: [58, 31, 8, 3],
      backgroundColor: ['#2A85FF', '#10B981', '#FBC13E', '#94A3B8'],
      borderColor: theme.panel,
      borderWidth: 2
    }]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { color: theme.fg, usePointStyle: true } } }
  }
});`,
  },
  {
    id: "chartjs:polar-area",
    lib: "chartjs",
    slug: "polar-area",
    chartType: "polarArea",
    title: "Polar Area Chart",
    category: "composition",
    domId: "viz-chartjs-polar-area",
    description: "Equal-angle segments whose radius scales proportionally with value.",
    docNote: "type: 'polarArea' uses scales.r radial grid and ticks.",
    initJs: `new Chart(el, {
  type: 'polarArea',
  data: {
    labels: ['Design', 'Icons', 'Charts', 'Fonts', 'Templates'],
    datasets: [{
      data: [88, 72, 64, 52, 41],
      backgroundColor: ['rgba(42,133,255,0.72)', 'rgba(16,185,129,0.72)', 'rgba(140,98,255,0.72)', 'rgba(251,193,62,0.72)', 'rgba(255,106,85,0.72)'],
      borderColor: theme.panel,
      borderWidth: 2
    }]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'right', labels: { color: theme.fg } } },
    scales: { r: { ticks: { color: theme.muted, backdropColor: 'transparent' }, grid: { color: theme.line } } }
  }
});`,
  },
  {
    id: "chartjs:radar",
    lib: "chartjs",
    slug: "radar",
    chartType: "radar",
    title: "Multi-Axis Radar",
    category: "profile",
    domId: "viz-chartjs-radar",
    description: "Compare 6 quality dimensions between two releases on a radial web.",
    docNote: "type: 'radar' with scales.r.pointLabels.color and backdropColor: 'transparent'.",
    initJs: `new Chart(el, {
  type: 'radar',
  data: {
    labels: ['A11y', 'Speed', 'Tokens', 'Dark Mode', 'Docs', 'Bundle'],
    datasets: [
      { label: 'v2.2', data: [94, 90, 96, 98, 92, 88], borderColor: '#2A85FF', backgroundColor: 'rgba(42,133,255,0.2)', pointBackgroundColor: '#2A85FF' },
      { label: 'v1.8', data: [76, 82, 70, 68, 74, 80], borderColor: '#FF6A55', backgroundColor: 'rgba(255,106,85,0.16)', pointBackgroundColor: '#FF6A55' }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: theme.fg } } },
    scales: {
      r: {
        min: 0, max: 100,
        ticks: { color: theme.muted, backdropColor: 'transparent', stepSize: 25 },
        grid: { color: theme.line },
        angleLines: { color: theme.line },
        pointLabels: { color: theme.fg, font: { size: 11 } }
      }
    }
  }
});`,
  },
  {
    id: "chartjs:scatter",
    lib: "chartjs",
    slug: "scatter",
    chartType: "scatter",
    title: "Correlation Scatter",
    category: "distribution",
    domId: "viz-chartjs-scatter",
    description: "Inspect correlation between payload size (KB) and render latency (ms).",
    docNote: "type: 'scatter' takes { x, y } point objects on linear x/y scales.",
    initJs: `new Chart(el, {
  type: 'scatter',
  data: {
    datasets: [
      { label: 'SSR Views', data: [{x:12,y:18},{x:18,y:24},{x:25,y:29},{x:32,y:34},{x:41,y:42},{x:48,y:46}], backgroundColor: '#10B981', pointRadius: 6 },
      { label: 'Client Hydration', data: [{x:22,y:38},{x:30,y:48},{x:38,y:59},{x:46,y:72},{x:55,y:86},{x:64,y:95}], backgroundColor: '#8C62FF', pointRadius: 6 }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: theme.fg } } },
    scales: {
      x: { title: { display: true, text: 'Bundle (KB)', color: theme.muted }, ticks: { color: theme.muted }, grid: { color: theme.line } },
      y: { title: { display: true, text: 'Latency (ms)', color: theme.muted }, ticks: { color: theme.muted }, grid: { color: theme.line } }
    }
  }
});`,
  },
  {
    id: "chartjs:bubble",
    lib: "chartjs",
    slug: "bubble",
    chartType: "bubble",
    title: "3D Bubble Chart",
    category: "distribution",
    domId: "viz-chartjs-bubble",
    description: "Plot 3 dimensions simultaneously using x, y, and pixel radius r.",
    docNote: "type: 'bubble' expects { x, y, r } objects where r is pixel radius.",
    initJs: `new Chart(el, {
  type: 'bubble',
  data: {
    datasets: [
      { label: 'Core Kits', data: [{x:18,y:42,r:11},{x:34,y:66,r:16},{x:52,y:58,r:12},{x:74,y:82,r:20}], backgroundColor: 'rgba(42,133,255,0.65)', borderColor: '#2A85FF' },
      { label: 'Experimental', data: [{x:26,y:25,r:8},{x:45,y:38,r:13},{x:64,y:44,r:10},{x:82,y:62,r:14}], backgroundColor: 'rgba(236,72,153,0.6)', borderColor: '#EC4899' }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: theme.fg } } },
    scales: {
      x: { min: 0, max: 100, ticks: { color: theme.muted }, grid: { color: theme.line } },
      y: { min: 0, max: 100, ticks: { color: theme.muted }, grid: { color: theme.line } }
    }
  }
});`,
  },

  // ── Apache ECharts (12 series types) ────────────────────────────────────
  {
    id: "echarts:bar-trend",
    lib: "echarts",
    slug: "bar-trend",
    chartType: "bar + line",
    title: "Multi-Series Bar & Trend",
    category: "comparison",
    domId: "viz-echarts",
    description: "Combo column and smooth line overlay for volume vs coverage.",
    docNote: "Combine type: 'bar' and type: 'line' in series[] with tooltip.trigger: 'axis'.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { trigger: 'axis', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  legend: { textStyle: { color: theme.fg }, bottom: 0 },
  grid: { left: 42, right: 16, top: 18, bottom: 36 },
  xAxis: { type: 'category', data: ['ReUI', 'Mantine', 'HeroUI', 'daisyUI', 'HyperUI', 'AI UI'], axisLabel: { color: theme.muted }, axisLine: { lineStyle: { color: theme.line } } },
  yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: theme.line, opacity: 0.65 } } },
  series: [
    { name: 'Components', type: 'bar', data: [87, 123, 73, 68, 68, 109], itemStyle: { color: '#6366f1', borderRadius: [5, 5, 0, 0] } },
    { name: 'Live Previews', type: 'line', smooth: true, data: [87, 123, 24, 67, 68, 109], itemStyle: { color: '#f59e0b' } }
  ]
});`,
  },
  {
    id: "echarts:stacked-area",
    lib: "echarts",
    slug: "stacked-area",
    chartType: "line (area)",
    title: "Stacked Traffic Area",
    category: "trend",
    domId: "viz-echarts-stacked-area",
    description: "Stacked channel breakdown showing cumulative weekly session growth.",
    docNote: "type: 'line' with stack: 'total' and areaStyle: { opacity: 0.35 }.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { trigger: 'axis', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  legend: { textStyle: { color: theme.fg }, bottom: 0 },
  grid: { left: 44, right: 16, top: 18, bottom: 36 },
  xAxis: { type: 'category', boundaryGap: false, data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], axisLabel: { color: theme.muted }, axisLine: { lineStyle: { color: theme.line } } },
  yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: theme.line, opacity: 0.65 } } },
  series: [
    { name: 'Direct', type: 'line', stack: 'total', smooth: true, areaStyle: { opacity: 0.35 }, itemStyle: { color: '#2A85FF' }, data: [120, 132, 145, 160, 190, 210, 225] },
    { name: 'Organic', type: 'line', stack: 'total', smooth: true, areaStyle: { opacity: 0.35 }, itemStyle: { color: '#10B981' }, data: [220, 240, 265, 290, 310, 340, 370] },
    { name: 'Referral', type: 'line', stack: 'total', smooth: true, areaStyle: { opacity: 0.35 }, itemStyle: { color: '#8C62FF' }, data: [80, 95, 110, 125, 135, 150, 165] }
  ]
});`,
  },
  {
    id: "echarts:pie-rose",
    lib: "echarts",
    slug: "pie-rose",
    chartType: "pie",
    title: "Nightingale Rose Composition",
    category: "composition",
    domId: "viz-echarts-pie-rose",
    description: "Polar radius-encoded pie chart for comparing uneven category shares.",
    docNote: "type: 'pie' with roseType: 'area' and radius: ['22%', '68%'].",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { trigger: 'item', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  legend: { bottom: 0, textStyle: { color: theme.fg } },
  series: [{
    name: 'Tokens',
    type: 'pie',
    radius: ['22%', '68%'],
    center: ['50%', '45%'],
    roseType: 'area',
    itemStyle: { borderRadius: 6, borderColor: theme.panel, borderWidth: 2 },
    label: { color: theme.muted, fontSize: 11 },
    data: [
      { value: 42, name: 'Colors', itemStyle: { color: '#2A85FF' } },
      { value: 34, name: 'Spacing', itemStyle: { color: '#10B981' } },
      { value: 28, name: 'Type', itemStyle: { color: '#8C62FF' } },
      { value: 22, name: 'Radius', itemStyle: { color: '#FBC13E' } },
      { value: 18, name: 'Motion', itemStyle: { color: '#FF6A55' } }
    ]
  }]
});`,
  },
  {
    id: "echarts:scatter",
    lib: "echarts",
    slug: "scatter",
    chartType: "scatter",
    title: "Multi-Group Scatter",
    category: "distribution",
    domId: "viz-echarts-scatter",
    description: "Compare two clusters across continuous X/Y metrics.",
    docNote: "type: 'scatter' with symbolSize and itemStyle.opacity.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { trigger: 'item', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  legend: { bottom: 0, textStyle: { color: theme.fg } },
  grid: { left: 40, right: 16, top: 18, bottom: 36 },
  xAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: theme.line, opacity: 0.5 } } },
  yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: theme.line, opacity: 0.5 } } },
  series: [
    { name: 'Cluster A', type: 'scatter', symbolSize: 11, itemStyle: { color: '#2A85FF', opacity: 0.85 }, data: [[10,22],[18,34],[24,29],[32,48],[41,54],[48,62]] },
    { name: 'Cluster B', type: 'scatter', symbolSize: 11, itemStyle: { color: '#10B981', opacity: 0.85 }, data: [[22,15],[30,28],[44,36],[56,42],[68,58],[76,71]] }
  ]
});`,
  },
  {
    id: "echarts:radar",
    lib: "echarts",
    slug: "radar",
    chartType: "radar",
    title: "Budget vs Actual Radar",
    category: "profile",
    domId: "viz-echarts-radar",
    description: "Multi-indicator radar polygon comparing allocated vs actual spend.",
    docNote: "Define radar.indicator[] with max bounds and type: 'radar' series.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  legend: { bottom: 0, textStyle: { color: theme.fg } },
  radar: {
    radius: '62%',
    center: ['50%', '46%'],
    indicator: [
      { name: 'Design', max: 100 }, { name: 'Frontend', max: 100 }, { name: 'Infra', max: 100 },
      { name: 'QA', max: 100 }, { name: 'Docs', max: 100 }
    ],
    axisName: { color: theme.muted },
    splitLine: { lineStyle: { color: theme.line } },
    splitArea: { show: false },
    axisLine: { lineStyle: { color: theme.line } }
  },
  series: [{
    type: 'radar',
    data: [
      { value: [85, 92, 74, 88, 95], name: 'Target', itemStyle: { color: '#2A85FF' }, areaStyle: { opacity: 0.2 } },
      { value: [78, 86, 82, 72, 80], name: 'Actual', itemStyle: { color: '#10B981' }, areaStyle: { opacity: 0.2 } }
    ]
  }]
});`,
  },
  {
    id: "echarts:heatmap",
    lib: "echarts",
    slug: "heatmap",
    chartType: "heatmap",
    title: "Activity Heatmap",
    category: "distribution",
    domId: "viz-echarts-heatmap",
    description: "Day-by-hour activity density matrix with sequential color ramp.",
    docNote: "type: 'heatmap' paired with visualMap.inRange.color sequential ramp.",
    initJs: `var ec = echarts.init(el);
var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
var hrs = ['9a', '11a', '1p', '3p', '5p', '7p'];
var pts = [];
for (var d = 0; d < 5; d++) for (var h = 0; h < 6; h++) pts.push([h, d, Math.round(2 + ((d * 3 + h * 5) % 9))]);
ec.setOption({
  tooltip: { position: 'top', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  grid: { left: 42, right: 16, top: 12, bottom: 28 },
  xAxis: { type: 'category', data: hrs, axisLabel: { color: theme.muted }, splitArea: { show: true } },
  yAxis: { type: 'category', data: days, axisLabel: { color: theme.muted }, splitArea: { show: true } },
  visualMap: { min: 1, max: 10, show: false, inRange: { color: ['#1e293b', '#2563eb', '#38bdf8', '#4ade80'] } },
  series: [{ type: 'heatmap', data: pts, label: { show: true, color: '#fff', fontSize: 10 } }]
});`,
  },
  {
    id: "echarts:funnel",
    lib: "echarts",
    slug: "funnel",
    chartType: "funnel",
    title: "Conversion Funnel",
    category: "composition",
    domId: "viz-echarts-funnel",
    description: "Stage-by-stage drop-off funnel from discovery to production install.",
    docNote: "type: 'funnel' with sort: 'descending' and centered labels.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { trigger: 'item', formatter: '{b}: {c}%', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  series: [{
    name: 'Funnel', type: 'funnel', left: '12%', width: '76%', top: 14, bottom: 14, sort: 'descending', gap: 3,
    label: { show: true, position: 'inside', color: '#fff', formatter: '{b} ({c}%)' },
    itemStyle: { borderColor: theme.panel, borderWidth: 1 },
    data: [
      { value: 100, name: 'Visited', itemStyle: { color: '#2A85FF' } },
      { value: 74, name: 'Filtered', itemStyle: { color: '#8C62FF' } },
      { value: 48, name: 'Previewed', itemStyle: { color: '#00C7BE' } },
      { value: 29, name: 'Sent to MCP', itemStyle: { color: '#10B981' } }
    ]
  }]
});`,
  },
  {
    id: "echarts:gauge",
    lib: "echarts",
    slug: "gauge",
    chartType: "gauge",
    title: "Speedometer KPI Gauge",
    category: "kpi",
    domId: "viz-echarts-gauge",
    description: "Animated progress gauge with rounded progress arc and numeric readout.",
    docNote: "type: 'gauge' with progress: { show: true, roundCap: true }.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  series: [{
    type: 'gauge',
    startAngle: 200, endAngle: -20, min: 0, max: 100,
    progress: { show: true, width: 14, roundCap: true, itemStyle: { color: '#2A85FF' } },
    axisLine: { roundCap: true, lineStyle: { width: 14, color: [[1, theme.line]] } },
    pointer: { show: false },
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: { show: false },
    title: { offsetCenter: [0, '30%'], fontSize: 12, color: theme.muted },
    detail: { valueAnimation: true, fontSize: 28, fontWeight: 700, offsetCenter: [0, '-4%'], formatter: '{value}%', color: theme.strong },
    data: [{ value: 86, name: 'Cache Hit Rate' }]
  }]
});`,
  },
  {
    id: "echarts:treemap",
    lib: "echarts",
    slug: "treemap",
    chartType: "treemap",
    title: "Hierarchical Treemap",
    category: "composition",
    domId: "viz-echarts-treemap",
    description: "Proportional area rectangles for nested bundle or category sizes.",
    docNote: "type: 'treemap' maps node value to rectangle area.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  series: [{
    type: 'treemap',
    roam: false,
    breadcrumb: { show: false },
    itemStyle: { borderColor: theme.panel, borderWidth: 2, gapWidth: 2 },
    label: { show: true, color: '#fff', fontSize: 12 },
    data: [
      { name: 'ReUI (1264)', value: 1264, itemStyle: { color: '#2A85FF' } },
      { name: 'UI Kits (320)', value: 320, itemStyle: { color: '#8C62FF' } },
      { name: 'Mantine (123)', value: 123, itemStyle: { color: '#10B981' } },
      { name: 'AI UI (109)', value: 109, itemStyle: { color: '#00C7BE' } },
      { name: 'HeroUI (73)', value: 73, itemStyle: { color: '#FBC13E' } },
      { name: 'daisyUI (68)', value: 68, itemStyle: { color: '#FF6A55' } }
    ]
  }]
});`,
  },
  {
    id: "echarts:sunburst",
    lib: "echarts",
    slug: "sunburst",
    chartType: "sunburst",
    title: "Sunburst Hierarchy",
    category: "composition",
    domId: "viz-echarts-sunburst",
    description: "Multi-ring hierarchical donut showing parent groups and leaf items.",
    docNote: "type: 'sunburst' renders recursive children[] rings.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  series: [{
    type: 'sunburst',
    radius: ['16%', '90%'],
    itemStyle: { borderRadius: 4, borderColor: theme.panel, borderWidth: 2 },
    label: { color: '#fff', fontSize: 10, rotate: 'radial' },
    data: [
      { name: 'React', itemStyle: { color: '#2A85FF' }, children: [{ name: 'ReUI', value: 45 }, { name: 'Mantine', value: 25 }, { name: 'HeroUI', value: 18 }] },
      { name: 'HTML', itemStyle: { color: '#10B981' }, children: [{ name: 'daisyUI', value: 24 }, { name: 'HyperUI', value: 22 }] },
      { name: 'Viz', itemStyle: { color: '#8C62FF' }, children: [{ name: 'ECharts', value: 16 }, { name: 'D3', value: 14 }] }
    ]
  }]
});`,
  },
  {
    id: "echarts:candlestick",
    lib: "echarts",
    slug: "candlestick",
    chartType: "candlestick",
    title: "OHLC Candlestick",
    category: "distribution",
    domId: "viz-echarts-candlestick",
    description: "Financial [open, close, lowest, highest] bars with semantic up/down colors.",
    docNote: "type: 'candlestick' expects [open, close, low, high] tuples.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { trigger: 'axis', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  grid: { left: 42, right: 16, top: 16, bottom: 28 },
  xAxis: { data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], axisLabel: { color: theme.muted }, axisLine: { lineStyle: { color: theme.line } } },
  yAxis: { scale: true, axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: theme.line, opacity: 0.6 } } },
  series: [{
    type: 'candlestick',
    itemStyle: { color: '#10B981', color0: '#FF6A55', borderColor: '#10B981', borderColor0: '#FF6A55' },
    data: [[142, 147, 140, 149], [147, 151, 145, 153], [151, 146, 144, 152], [146, 154, 145, 156], [154, 159, 152, 161]]
  }]
});`,
  },
  {
    id: "echarts:boxplot",
    lib: "echarts",
    slug: "boxplot",
    chartType: "boxplot",
    title: "Quartile Boxplot",
    category: "distribution",
    domId: "viz-echarts-boxplot",
    description: "Compare min, Q1, median, Q3, and max latency distributions.",
    docNote: "type: 'boxplot' takes [min, Q1, median, Q3, max] 5-number summaries.",
    initJs: `var ec = echarts.init(el);
ec.setOption({
  tooltip: { trigger: 'item', backgroundColor: theme.panel2, borderColor: theme.line, textStyle: { color: theme.fg } },
  grid: { left: 42, right: 16, top: 16, bottom: 28 },
  xAxis: { type: 'category', data: ['API', 'SSR', 'Static', 'MCP'], axisLabel: { color: theme.muted }, axisLine: { lineStyle: { color: theme.line } } },
  yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: theme.line, opacity: 0.6 } } },
  series: [{
    type: 'boxplot',
    itemStyle: { color: 'rgba(42,133,255,0.28)', borderColor: '#2A85FF', borderWidth: 2 },
    data: [[12, 18, 24, 32, 44], [18, 24, 31, 39, 52], [4, 7, 10, 14, 19], [8, 12, 16, 22, 29]]
  }]
});`,
  },

  // ── ApexCharts (16 types) ───────────────────────────────────────────────
  {
    id: "apexcharts:area-spark",
    lib: "apexcharts",
    slug: "area-spark",
    chartType: "area",
    title: "Smooth Area Trend",
    category: "trend",
    domId: "viz-apex",
    description: "Gradient area curve with dashed horizontal gridlines and adaptive tooltip.",
    docNote: "chart.type: 'area' with fill.type: 'gradient' and theme.mode.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'area', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [{ name: 'Token Coverage', data: [48, 64, 72, 81, 88, 94, 100] }],
  xaxis: { categories: ['v1.0', 'v1.2', 'v1.4', 'v1.6', 'v1.8', 'v2.0', 'v2.2'], labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line }, axisTicks: { color: theme.line } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  colors: ['#22c55e'],
  stroke: { curve: 'smooth', width: 2.5 },
  fill: { type: 'gradient', gradient: { opacityFrom: 0.38, opacityTo: 0.04 } },
  grid: { borderColor: theme.line, strokeDashArray: 4 },
  dataLabels: { enabled: false }
}).render();`,
  },
  {
    id: "apexcharts:multi-line",
    lib: "apexcharts",
    slug: "multi-line",
    chartType: "line",
    title: "Dashed Target vs Actual Line",
    category: "trend",
    domId: "viz-apex-multi-line",
    description: "Compare solid actuals against a dashed target baseline.",
    docNote: "chart.type: 'line' with stroke.dashArray: [0, 6] per series.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'line', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [
    { name: 'Actual', data: [31, 40, 48, 56, 69, 82] },
    { name: 'Target', data: [35, 42, 50, 58, 66, 75] }
  ],
  xaxis: { categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  colors: ['#2A85FF', '#FBC13E'],
  stroke: { width: [3, 2.5], curve: 'smooth', dashArray: [0, 6] },
  grid: { borderColor: theme.line, strokeDashArray: 4 },
  legend: { position: 'bottom', labels: { colors: theme.fg } }
}).render();`,
  },
  {
    id: "apexcharts:range-area",
    lib: "apexcharts",
    slug: "range-area",
    chartType: "rangeArea",
    title: "Confidence Range Area",
    category: "trend",
    domId: "viz-apex-range-area",
    description: "Plot min-max confidence bands across categories using [low, high] pairs.",
    docNote: "chart.type: 'rangeArea' takes { x, y: [min, max] } points.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'rangeArea', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [{
    name: 'Latency Band (ms)',
    data: [
      { x: 'Mon', y: [14, 28] }, { x: 'Tue', y: [16, 32] }, { x: 'Wed', y: [12, 24] },
      { x: 'Thu', y: [18, 36] }, { x: 'Fri', y: [15, 29] }, { x: 'Sat', y: [11, 21] }
    ]
  }],
  colors: ['#8C62FF'],
  stroke: { curve: 'smooth', width: 2 },
  fill: { opacity: 0.28 },
  xaxis: { labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  grid: { borderColor: theme.line, strokeDashArray: 4 }
}).render();`,
  },
  {
    id: "apexcharts:stacked-bar",
    lib: "apexcharts",
    slug: "stacked-bar",
    chartType: "bar (stacked)",
    title: "Stacked Column Breakdown",
    category: "comparison",
    domId: "viz-apex-stacked-bar",
    description: "Monthly stacked columns with rounded end caps and bottom legend.",
    docNote: "chart.stacked: true with borderRadiusApplication: 'end' & borderRadiusWhenStacked: 'all'.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'bar', height: 240, stacked: true, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [
    { name: 'Free', data: [44, 55, 41, 67, 52, 60] },
    { name: 'Pro', data: [23, 32, 33, 42, 38, 49] },
    { name: 'Enterprise', data: [11, 17, 15, 21, 24, 28] }
  ],
  xaxis: { categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  colors: ['#2A85FF', '#10B981', '#8C62FF'],
  plotOptions: { bar: { borderRadius: 4, borderRadiusApplication: 'end', borderRadiusWhenStacked: 'all', columnWidth: '48%' } },
  grid: { borderColor: theme.line, strokeDashArray: 4 },
  legend: { position: 'bottom', labels: { colors: theme.fg } },
  dataLabels: { enabled: false }
}).render();`,
  },
  {
    id: "apexcharts:horizontal-bar",
    lib: "apexcharts",
    slug: "horizontal-bar",
    chartType: "bar (horizontal)",
    title: "Horizontal Bar Ranking",
    category: "comparison",
    domId: "viz-apex-horizontal-bar",
    description: "Ranked horizontal bars ideal for long category labels.",
    docNote: "plotOptions.bar.horizontal: true with distributed: true.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'bar', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [{ name: 'Components', data: [1264, 123, 109, 73, 68] }],
  xaxis: { categories: ['ReUI', 'Mantine', 'AI UI', 'HeroUI', 'daisyUI'], labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  colors: ['#2A85FF', '#10B981', '#8C62FF', '#FBC13E', '#FF6A55'],
  plotOptions: { bar: { horizontal: true, distributed: true, borderRadius: 5, barHeight: '58%' } },
  grid: { borderColor: theme.line, strokeDashArray: 4 },
  legend: { show: false },
  dataLabels: { enabled: false }
}).render();`,
  },
  {
    id: "apexcharts:donut",
    lib: "apexcharts",
    slug: "donut",
    chartType: "donut",
    title: "Donut Share Breakdown",
    category: "composition",
    domId: "viz-apex-donut",
    description: "ApexCharts donut with center total label and bottom legend.",
    docNote: "chart.type: 'donut' with plotOptions.pie.donut.labels.total.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'donut', height: 245, background: 'transparent', foreColor: theme.fg },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [44, 28, 18, 10],
  labels: ['Tokens', 'Components', 'Presets', 'Templates'],
  colors: ['#2A85FF', '#10B981', '#8C62FF', '#FBC13E'],
  stroke: { colors: [theme.panel], width: 2 },
  plotOptions: { pie: { donut: { size: '66%', labels: { show: true, total: { show: true, label: 'Total', color: theme.muted } } } } },
  legend: { position: 'bottom', labels: { colors: theme.fg } },
  dataLabels: { enabled: false }
}).render();`,
  },
  {
    id: "apexcharts:pie",
    lib: "apexcharts",
    slug: "pie",
    chartType: "pie",
    title: "Pie Distribution",
    category: "composition",
    domId: "viz-apex-pie",
    description: "Full pie chart with theme-matched slice borders.",
    docNote: "chart.type: 'pie' with single-dimensional series[] and labels[].",
    initJs: `new ApexCharts(el, {
  chart: { type: 'pie', height: 245, background: 'transparent', foreColor: theme.fg },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [52, 26, 14, 8],
  labels: ['Web', 'iOS', 'Android', 'Desktop'],
  colors: ['#2A85FF', '#00C7BE', '#8C62FF', '#FE964A'],
  stroke: { colors: [theme.panel], width: 2 },
  legend: { position: 'bottom', labels: { colors: theme.fg } }
}).render();`,
  },
  {
    id: "apexcharts:polar-area",
    lib: "apexcharts",
    slug: "polar-area",
    chartType: "polarArea",
    title: "Polar Area Rings",
    category: "composition",
    domId: "viz-apex-polar-area",
    description: "Radial sector slices scaled by magnitude.",
    docNote: "chart.type: 'polarArea' with fill.opacity: 0.85.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'polarArea', height: 245, background: 'transparent', foreColor: theme.fg },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [42, 34, 28, 22, 16],
  labels: ['Color', 'Space', 'Type', 'Radius', 'Shadow'],
  colors: ['#2A85FF', '#10B981', '#8C62FF', '#FBC13E', '#FF6A55'],
  stroke: { colors: [theme.panel] },
  fill: { opacity: 0.85 },
  yaxis: { show: false },
  legend: { position: 'bottom', labels: { colors: theme.fg } }
}).render();`,
  },
  {
    id: "apexcharts:radial-gauge",
    lib: "apexcharts",
    slug: "radial-gauge",
    chartType: "radialBar",
    title: "KPI Radial Gauge",
    category: "kpi",
    domId: "viz-apex-radial-gauge",
    description: "Single KPI progress arc to 100% with rounded track and center readout.",
    docNote: "chart.type: 'radialBar' with startAngle: -135, endAngle: 135.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'radialBar', height: 250, background: 'transparent', foreColor: theme.fg },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [78],
  labels: ['Accessibility Score'],
  colors: ['#2A85FF'],
  plotOptions: {
    radialBar: {
      startAngle: -135,
      endAngle: 135,
      hollow: { size: '64%' },
      track: { background: theme.line, strokeWidth: '100%' },
      dataLabels: {
        name: { color: theme.muted, fontSize: '12px', offsetY: 20 },
        value: { color: theme.strong, fontSize: '26px', fontWeight: 700, offsetY: -14 }
      }
    }
  },
  stroke: { lineCap: 'round' }
}).render();`,
  },
  {
    id: "apexcharts:radar",
    lib: "apexcharts",
    slug: "radar",
    chartType: "radar",
    title: "Multi-Series Radar",
    category: "profile",
    domId: "viz-apex-radar",
    description: "Compare multiple profiles across 6 capability axes.",
    docNote: "chart.type: 'radar' with plotOptions.radar.polygons connector colors.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'radar', height: 245, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [
    { name: 'Current', data: [88, 92, 84, 95, 79, 90] },
    { name: 'Baseline', data: [65, 72, 68, 70, 60, 74] }
  ],
  xaxis: { categories: ['Speed', 'A11y', 'SEO', 'Tokens', 'Tests', 'DX'], labels: { style: { colors: [theme.muted, theme.muted, theme.muted, theme.muted, theme.muted, theme.muted] } } },
  yaxis: { show: false },
  colors: ['#2A85FF', '#FF6A55'],
  plotOptions: { radar: { polygons: { strokeColors: theme.line, connectorColors: theme.line } } },
  legend: { position: 'bottom', labels: { colors: theme.fg } }
}).render();`,
  },
  {
    id: "apexcharts:scatter",
    lib: "apexcharts",
    slug: "scatter",
    chartType: "scatter",
    title: "Scatter Distribution",
    category: "distribution",
    domId: "viz-apex-scatter",
    description: "Plot two-variable clusters on numeric X/Y axes.",
    docNote: "chart.type: 'scatter' takes [x, y] coordinate tuples.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'scatter', height: 240, toolbar: { show: false }, zoom: { enabled: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [
    { name: 'Sample A', data: [[14, 22], [22, 35], [29, 31], [38, 46], [46, 54], [58, 66]] },
    { name: 'Sample B', data: [[19, 14], [27, 25], [36, 28], [49, 39], [61, 48], [72, 61]] }
  ],
  colors: ['#2A85FF', '#10B981'],
  xaxis: { tickAmount: 5, labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { tickAmount: 4, labels: { style: { colors: theme.muted } } },
  grid: { borderColor: theme.line, strokeDashArray: 4 },
  legend: { position: 'bottom', labels: { colors: theme.fg } }
}).render();`,
  },
  {
    id: "apexcharts:bubble",
    lib: "apexcharts",
    slug: "bubble",
    chartType: "bubble",
    title: "3D Bubble Plot",
    category: "distribution",
    domId: "viz-apex-bubble",
    description: "Encode a third numeric metric in bubble diameter.",
    docNote: "chart.type: 'bubble' expects [x, y, z] tuples.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'bubble', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [
    { name: 'North', data: [[15, 32, 22], [35, 58, 38], [62, 44, 28], [78, 72, 44]] },
    { name: 'South', data: [[24, 22, 18], [46, 38, 32], [58, 64, 26], [84, 52, 34]] }
  ],
  colors: ['#8C62FF', '#00C7BE'],
  dataLabels: { enabled: false },
  fill: { opacity: 0.78 },
  xaxis: { type: 'numeric', labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { max: 90, labels: { style: { colors: theme.muted } } },
  grid: { borderColor: theme.line, strokeDashArray: 4 },
  legend: { position: 'bottom', labels: { colors: theme.fg } }
}).render();`,
  },
  {
    id: "apexcharts:heatmap",
    lib: "apexcharts",
    slug: "heatmap",
    chartType: "heatmap",
    title: "Weekly Activity Heatmap",
    category: "distribution",
    domId: "viz-apex-heatmap",
    description: "Matrix heatmap with discrete intensity ranges.",
    docNote: "chart.type: 'heatmap' with plotOptions.heatmap.colorScale.ranges.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'heatmap', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [
    { name: 'Mon', data: [{x:'9a',y:22},{x:'11a',y:48},{x:'1p',y:65},{x:'3p',y:41},{x:'5p',y:78}] },
    { name: 'Tue', data: [{x:'9a',y:35},{x:'11a',y:72},{x:'1p',y:54},{x:'3p',y:82},{x:'5p',y:44}] },
    { name: 'Wed', data: [{x:'9a',y:18},{x:'11a',y:62},{x:'1p',y:88},{x:'3p',y:68},{x:'5p',y:52}] },
    { name: 'Thu', data: [{x:'9a',y:42},{x:'11a',y:56},{x:'1p',y:74},{x:'3p',y:90},{x:'5p',y:64}] }
  ],
  plotOptions: { heatmap: { radius: 4, colorScale: { ranges: [
    { from: 0, to: 30, color: '#1e3a8a', name: 'Low' },
    { from: 31, to: 65, color: '#2563eb', name: 'Med' },
    { from: 66, to: 100, color: '#10b981', name: 'High' }
  ] } } },
  stroke: { colors: [theme.panel], width: 2 },
  xaxis: { labels: { style: { colors: theme.muted } } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  dataLabels: { enabled: false },
  legend: { position: 'bottom', labels: { colors: theme.fg } }
}).render();`,
  },
  {
    id: "apexcharts:treemap",
    lib: "apexcharts",
    slug: "treemap",
    chartType: "treemap",
    title: "Treemap Allocation",
    category: "composition",
    domId: "viz-apex-treemap",
    description: "Proportional rectangle map for category weights.",
    docNote: "chart.type: 'treemap' takes { x, y } data items.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'treemap', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.fg },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [{
    data: [
      { x: 'Design Systems', y: 1747 },
      { x: 'ReUI', y: 1264 },
      { x: 'UI Kits', y: 320 },
      { x: 'Presets', y: 159 },
      { x: 'Mantine', y: 123 },
      { x: 'AI UI', y: 109 }
    ]
  }],
  colors: ['#2A85FF', '#10B981', '#8C62FF', '#FBC13E', '#00C7BE', '#FF6A55'],
  plotOptions: { treemap: { distributed: true, enableShades: false } },
  stroke: { colors: [theme.panel], width: 2 }
}).render();`,
  },
  {
    id: "apexcharts:candlestick",
    lib: "apexcharts",
    slug: "candlestick",
    chartType: "candlestick",
    title: "Financial OHLC Candlestick",
    category: "distribution",
    domId: "viz-apex-candlestick",
    description: "Interactive OHLC price action with semantic emerald/coral candles.",
    docNote: "chart.type: 'candlestick' expects { x, y: [open, high, low, close] }.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'candlestick', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [{
    data: [
      { x: 'Mon', y: [142, 149, 140, 147] },
      { x: 'Tue', y: [147, 153, 145, 151] },
      { x: 'Wed', y: [151, 152, 144, 146] },
      { x: 'Thu', y: [146, 156, 145, 154] },
      { x: 'Fri', y: [154, 161, 152, 159] }
    ]
  }],
  xaxis: { labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  grid: { borderColor: theme.line, strokeDashArray: 4 },
  plotOptions: { candlestick: { colors: { upward: '#10B981', downward: '#FF6A55' } } }
}).render();`,
  },
  {
    id: "apexcharts:boxplot",
    lib: "apexcharts",
    slug: "boxplot",
    chartType: "boxPlot",
    title: "Box & Whisker Plot",
    category: "distribution",
    domId: "viz-apex-boxplot",
    description: "Compare quartile spreads [min, Q1, median, Q3, max] across categories.",
    docNote: "chart.type: 'boxPlot' accepts [min, q1, median, q3, max] tuples.",
    initJs: `new ApexCharts(el, {
  chart: { type: 'boxPlot', height: 240, toolbar: { show: false }, background: 'transparent', foreColor: theme.muted },
  theme: { mode: theme.dark ? 'dark' : 'light' },
  series: [{
    type: 'boxPlot',
    data: [
      { x: 'API', y: [14, 20, 26, 34, 46] },
      { x: 'SSR', y: [18, 25, 33, 41, 55] },
      { x: 'Static', y: [5, 8, 11, 15, 21] },
      { x: 'Cache', y: [2, 4, 6, 9, 13] }
    ]
  }],
  plotOptions: { boxPlot: { colors: { upper: '#2A85FF', lower: '#10B981' } } },
  xaxis: { labels: { style: { colors: theme.muted } }, axisBorder: { color: theme.line } },
  yaxis: { labels: { style: { colors: theme.muted } } },
  grid: { borderColor: theme.line, strokeDashArray: 4 }
}).render();`,
  },

  // ── D3.js (8 types) ─────────────────────────────────────────────────────
  {
    id: "d3:bar-svg",
    lib: "d3",
    slug: "bar-svg",
    chartType: "scaleBand + rect",
    title: "Responsive SVG Bar Distribution",
    category: "comparison",
    domId: "viz-d3",
    description: "Custom D3 scaleBand + scaleLinear SVG bar chart with adaptive axes.",
    docNote: "Use d3.scaleBand().padding(0.28) and style axis text/paths explicitly.",
    initJs: `var data = [
  { label: 'Light', value: 1180, color: '#3b82f6' },
  { label: 'Dark', value: 425, color: '#6366f1' },
  { label: 'Mixed', value: 142, color: '#14b8a6' },
  { label: 'Warm', value: 310, color: '#f97316' },
  { label: 'Vibrant', value: 490, color: '#ec4899' }
];
var w = el.clientWidth || 440, h = 240, pad = { t: 16, r: 16, b: 30, l: 44 };
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var x = d3.scaleBand().domain(data.map(function(d){ return d.label; })).range([pad.l, w - pad.r]).padding(0.28);
var y = d3.scaleLinear().domain([0, d3.max(data, function(d){ return d.value; }) * 1.1]).range([h - pad.b, pad.t]);
svg.selectAll('rect').data(data).join('rect')
  .attr('x', function(d){ return x(d.label); })
  .attr('y', function(d){ return y(d.value); })
  .attr('width', x.bandwidth())
  .attr('height', function(d){ return (h - pad.b) - y(d.value); })
  .attr('rx', 6).attr('fill', function(d){ return d.color; });
var gx = svg.append('g').attr('transform', 'translate(0,' + (h - pad.b) + ')').call(d3.axisBottom(x));
var gy = svg.append('g').attr('transform', 'translate(' + pad.l + ',0)').call(d3.axisLeft(y).ticks(4));
[gx, gy].forEach(function(g){
  g.selectAll('text').attr('fill', theme.muted);
  g.selectAll('path,line').attr('stroke', theme.line);
});`,
  },
  {
    id: "d3:stacked-bar",
    lib: "d3",
    slug: "stacked-bar",
    chartType: "d3.stack()",
    title: "Stacked Bar Chart",
    category: "comparison",
    domId: "viz-d3-stacked-bar",
    description: "D3 stack layout comparing subgroup totals across quarters.",
    docNote: "d3.stack().keys(['a','b','c']) computes [y0, y1] pairs per bar.",
    initJs: `var rows = [
  { q: 'Q1', ui: 35, viz: 18, docs: 12 },
  { q: 'Q2', ui: 48, viz: 26, docs: 18 },
  { q: 'Q3', ui: 62, viz: 34, docs: 24 },
  { q: 'Q4', ui: 78, viz: 42, docs: 31 }
];
var keys = ['ui', 'viz', 'docs'];
var colors = d3.scaleOrdinal().domain(keys).range(['#2A85FF', '#10B981', '#8C62FF']);
var w = el.clientWidth || 440, h = 240, pad = { t: 16, r: 16, b: 30, l: 38 };
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var x = d3.scaleBand().domain(rows.map(function(d){ return d.q; })).range([pad.l, w - pad.r]).padding(0.32);
var y = d3.scaleLinear().domain([0, 165]).range([h - pad.b, pad.t]);
var stacked = d3.stack().keys(keys)(rows);
svg.selectAll('g.layer').data(stacked).join('g').attr('fill', function(d){ return colors(d.key); })
  .selectAll('rect').data(function(d){ return d; }).join('rect')
  .attr('x', function(d){ return x(d.data.q); }).attr('y', function(d){ return y(d[1]); })
  .attr('height', function(d){ return y(d[0]) - y(d[1]); }).attr('width', x.bandwidth()).attr('rx', 2);
var gx = svg.append('g').attr('transform', 'translate(0,' + (h - pad.b) + ')').call(d3.axisBottom(x));
var gy = svg.append('g').attr('transform', 'translate(' + pad.l + ',0)').call(d3.axisLeft(y).ticks(4));
[gx, gy].forEach(function(g){ g.selectAll('text').attr('fill', theme.muted); g.selectAll('path,line').attr('stroke', theme.line); });`,
  },
  {
    id: "d3:line-area",
    lib: "d3",
    slug: "line-area",
    chartType: "d3.line + d3.area",
    title: "Interactive Smooth Line & Area",
    category: "trend",
    domId: "viz-d3-line-area",
    description: "Monotone curve path with SVG linearGradient fill and data nodes.",
    docNote: "Use d3.curveMonotoneX with an SVG <linearGradient> fill.",
    initJs: `var data = [18, 32, 29, 48, 62, 58, 79, 94];
var w = el.clientWidth || 440, h = 240, pad = { t: 18, r: 18, b: 28, l: 38 };
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var grad = svg.append('defs').append('linearGradient').attr('id', 'd3-area-grad').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
grad.append('stop').attr('offset', '0%').attr('stop-color', '#2A85FF').attr('stop-opacity', 0.35);
grad.append('stop').attr('offset', '100%').attr('stop-color', '#2A85FF').attr('stop-opacity', 0.02);
var x = d3.scaleLinear().domain([0, data.length - 1]).range([pad.l, w - pad.r]);
var y = d3.scaleLinear().domain([0, 105]).range([h - pad.b, pad.t]);
var area = d3.area().x(function(d, i){ return x(i); }).y0(h - pad.b).y1(function(d){ return y(d); }).curve(d3.curveMonotoneX);
var line = d3.line().x(function(d, i){ return x(i); }).y(function(d){ return y(d); }).curve(d3.curveMonotoneX);
svg.append('path').datum(data).attr('fill', 'url(#d3-area-grad)').attr('d', area);
svg.append('path').datum(data).attr('fill', 'none').attr('stroke', '#2A85FF').attr('stroke-width', 2.5).attr('d', line);
svg.selectAll('circle').data(data).join('circle').attr('cx', function(d, i){ return x(i); }).attr('cy', function(d){ return y(d); }).attr('r', 4).attr('fill', '#2A85FF').attr('stroke', theme.panel).attr('stroke-width', 1.5);
var gx = svg.append('g').attr('transform', 'translate(0,' + (h - pad.b) + ')').call(d3.axisBottom(x).ticks(7).tickFormat(function(i){ return 'W' + (i + 1); }));
var gy = svg.append('g').attr('transform', 'translate(' + pad.l + ',0)').call(d3.axisLeft(y).ticks(4));
[gx, gy].forEach(function(g){
  g.selectAll('text').attr('fill', theme.muted);
  g.selectAll('path,line').attr('stroke', theme.line);
});`,
  },
  {
    id: "d3:donut-arc",
    lib: "d3",
    slug: "donut-arc",
    chartType: "d3.pie + d3.arc",
    title: "Segmented Donut Arcs",
    category: "composition",
    domId: "viz-d3-donut-arc",
    description: "D3 pie + rounded arc generator with center total readout.",
    docNote: "d3.arc().innerRadius(r*0.62).outerRadius(r).cornerRadius(5).",
    initJs: `var items = [
  { name: 'UI', val: 44, c: '#2A85FF' },
  { name: 'Charts', val: 24, c: '#10B981' },
  { name: 'Icons', val: 18, c: '#8C62FF' },
  { name: 'Fonts', val: 14, c: '#FBC13E' }
];
var w = el.clientWidth || 440, h = 240, r = Math.min(w, h) * 0.4;
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var g = svg.append('g').attr('transform', 'translate(' + (w / 2) + ',' + (h / 2) + ')');
var pie = d3.pie().value(function(d){ return d.val; }).padAngle(0.03);
var arc = d3.arc().innerRadius(r * 0.62).outerRadius(r).cornerRadius(5);
g.selectAll('path').data(pie(items)).join('path').attr('d', arc).attr('fill', function(d){ return d.data.c; });
g.append('text').attr('text-anchor', 'middle').attr('dy', '-0.1em').attr('fill', theme.strong).style('font-size', '20px').style('font-weight', '700').text('100%');
g.append('text').attr('text-anchor', 'middle').attr('dy', '1.3em').attr('fill', theme.muted).style('font-size', '11px').text('Offline Assets');`,
  },
  {
    id: "d3:scatter-plot",
    lib: "d3",
    slug: "scatter-plot",
    chartType: "circle scatter",
    title: "Bubble Scatter Plot",
    category: "distribution",
    domId: "viz-d3-scatter-plot",
    description: "Multi-dimensional scatter plot encoding magnitude via bubble radius.",
    docNote: "Map x/y via d3.scaleLinear() and r directly to SVG <circle>.",
    initJs: `var pts = [
  { x: 15, y: 28, r: 7, c: '#2A85FF' }, { x: 28, y: 42, r: 10, c: '#10B981' },
  { x: 42, y: 36, r: 8, c: '#8C62FF' }, { x: 56, y: 68, r: 13, c: '#FBC13E' },
  { x: 72, y: 58, r: 9, c: '#FF6A55' }, { x: 86, y: 84, r: 15, c: '#00C7BE' }
];
var w = el.clientWidth || 440, h = 240, pad = { t: 18, r: 20, b: 28, l: 38 };
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var x = d3.scaleLinear().domain([0, 100]).range([pad.l, w - pad.r]);
var y = d3.scaleLinear().domain([0, 100]).range([h - pad.b, pad.t]);
svg.selectAll('circle').data(pts).join('circle')
  .attr('cx', function(d){ return x(d.x); }).attr('cy', function(d){ return y(d.y); })
  .attr('r', function(d){ return d.r; }).attr('fill', function(d){ return d.c; }).attr('fill-opacity', 0.8);
var gx = svg.append('g').attr('transform', 'translate(0,' + (h - pad.b) + ')').call(d3.axisBottom(x).ticks(5));
var gy = svg.append('g').attr('transform', 'translate(' + pad.l + ',0)').call(d3.axisLeft(y).ticks(4));
[gx, gy].forEach(function(g){
  g.selectAll('text').attr('fill', theme.muted);
  g.selectAll('path,line').attr('stroke', theme.line);
});`,
  },
  {
    id: "d3:histogram",
    lib: "d3",
    slug: "histogram",
    chartType: "d3.bin()",
    title: "Binned Frequency Histogram",
    category: "distribution",
    domId: "viz-d3-histogram",
    description: "Group raw numeric samples into equal-width frequency bins.",
    docNote: "d3.bin().domain(x.domain()).thresholds(x.ticks(10)) bins raw samples.",
    initJs: `var raw = [12,15,18,21,22,24,25,28,31,32,33,35,36,38,41,42,44,45,46,48,51,52,55,58,62,64,68,72,78,84,34,37,39,40,43,47];
var w = el.clientWidth || 440, h = 240, pad = { t: 16, r: 16, b: 28, l: 38 };
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var x = d3.scaleLinear().domain([0, 90]).range([pad.l, w - pad.r]);
var bins = d3.bin().domain(x.domain()).thresholds(x.ticks(9))(raw);
var y = d3.scaleLinear().domain([0, d3.max(bins, function(d){ return d.length; }) + 1]).range([h - pad.b, pad.t]);
svg.selectAll('rect').data(bins).join('rect')
  .attr('x', function(d){ return x(d.x0) + 2; })
  .attr('y', function(d){ return y(d.length); })
  .attr('width', function(d){ return Math.max(0, x(d.x1) - x(d.x0) - 4); })
  .attr('height', function(d){ return (h - pad.b) - y(d.length); })
  .attr('rx', 3).attr('fill', '#10B981');
var gx = svg.append('g').attr('transform', 'translate(0,' + (h - pad.b) + ')').call(d3.axisBottom(x).ticks(6));
var gy = svg.append('g').attr('transform', 'translate(' + pad.l + ',0)').call(d3.axisLeft(y).ticks(4));
[gx, gy].forEach(function(g){ g.selectAll('text').attr('fill', theme.muted); g.selectAll('path,line').attr('stroke', theme.line); });`,
  },
  {
    id: "d3:heatmap",
    lib: "d3",
    slug: "heatmap",
    chartType: "scaleSequential",
    title: "Sequential SVG Heatmap",
    category: "distribution",
    domId: "viz-d3-heatmap",
    description: "2D matrix using d3.scaleSequential(d3.interpolateBlues) color ramp.",
    docNote: "Combine two scaleBand axes with d3.scaleSequential().",
    initJs: `var cols = ['A', 'B', 'C', 'D', 'E'], rows = ['R1', 'R2', 'R3', 'R4'];
var cells = [];
rows.forEach(function(r, ri){ cols.forEach(function(c, ci){ cells.push({ r: r, c: c, v: ((ri * 19 + ci * 23) % 90) + 10 }); }); });
var w = el.clientWidth || 440, h = 240, pad = { t: 14, r: 16, b: 28, l: 38 };
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var x = d3.scaleBand().domain(cols).range([pad.l, w - pad.r]).padding(0.08);
var y = d3.scaleBand().domain(rows).range([pad.t, h - pad.b]).padding(0.08);
var color = d3.scaleSequential().interpolator(d3.interpolateViridis).domain([0, 100]);
svg.selectAll('rect').data(cells).join('rect')
  .attr('x', function(d){ return x(d.c); }).attr('y', function(d){ return y(d.r); })
  .attr('width', x.bandwidth()).attr('height', y.bandwidth()).attr('rx', 5).attr('fill', function(d){ return color(d.v); });
var gx = svg.append('g').attr('transform', 'translate(0,' + (h - pad.b) + ')').call(d3.axisBottom(x).tickSize(0));
var gy = svg.append('g').attr('transform', 'translate(' + pad.l + ',0)').call(d3.axisLeft(y).tickSize(0));
[gx, gy].forEach(function(g){ g.select('.domain').remove(); g.selectAll('text').attr('fill', theme.muted); });`,
  },
  {
    id: "d3:treemap",
    lib: "d3",
    slug: "treemap",
    chartType: "d3.treemap()",
    title: "D3 Hierarchy Treemap",
    category: "composition",
    domId: "viz-d3-treemap",
    description: "Nested rectangular subdivision via d3.hierarchy() and d3.treemap().",
    docNote: "d3.hierarchy(data).sum(d => d.value) feeds d3.treemap().size([w, h]).",
    initJs: `var tree = {
  name: 'root',
  children: [
    { name: 'ReUI', value: 1264, c: '#2A85FF' },
    { name: 'UI Kits', value: 320, c: '#8C62FF' },
    { name: 'Mantine', value: 123, c: '#10B981' },
    { name: 'AI UI', value: 109, c: '#00C7BE' },
    { name: 'HeroUI', value: 73, c: '#FBC13E' },
    { name: 'daisyUI', value: 68, c: '#FF6A55' }
  ]
};
var w = el.clientWidth || 440, h = 240;
var root = d3.hierarchy(tree).sum(function(d){ return d.value; });
d3.treemap().size([w, h]).padding(3)(root);
var svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).style('width', '100%').style('height', '100%');
var node = svg.selectAll('g').data(root.leaves()).join('g').attr('transform', function(d){ return 'translate(' + d.x0 + ',' + d.y0 + ')'; });
node.append('rect').attr('width', function(d){ return d.x1 - d.x0; }).attr('height', function(d){ return d.y1 - d.y0; }).attr('rx', 6).attr('fill', function(d){ return d.data.c; });
node.append('text').attr('x', 8).attr('y', 20).attr('fill', '#fff').style('font-size', '11px').style('font-weight', '600').text(function(d){ return d.data.name; });`,
  },

  // ── Tabulator (5 grid patterns) ─────────────────────────────────────────
  {
    id: "tabulator:sortable-grid",
    lib: "tabulator",
    slug: "sortable-grid",
    chartType: "headerFilter",
    title: "Interactive Sortable Data Grid",
    category: "table",
    domId: "viz-tabulator",
    fullWidth: true,
    description: "Client-sortable catalog table with live header input filtering.",
    docNote: "Add headerFilter: 'input' and sorter: 'string' | 'number' per column.",
    initJs: `new Tabulator(el, {
  layout: 'fitColumns',
  height: '240px',
  data: [
    { library: 'ReUI (shadcn)', stack: 'React + Tailwind', items: 1264, preview: 'Live (Radix + Base UI)', license: 'MIT' },
    { library: 'Mantine UI', stack: 'React + CSS Modules', items: 123, preview: 'Live (Vendored)', license: 'MIT' },
    { library: 'GradientDeck AI', stack: 'React + Motion', items: 109, preview: 'Live (Interactive)', license: 'MIT' },
    { library: 'HeroUI v3', stack: 'React + React Aria', items: 73, preview: 'Live CSS + Docs', license: 'MIT' },
    { library: 'daisyUI 5', stack: 'HTML + Tailwind CSS', items: 68, preview: 'Live (35 Themes)', license: 'MIT' },
    { library: 'HyperUI', stack: 'HTML + Tailwind CSS', items: 68, preview: 'Live (Light/Dark)', license: 'MIT' },
    { library: 'Base UI', stack: 'React Headless', items: 37, preview: 'Docs + ReUI Render', license: 'MIT' }
  ],
  columns: [
    { title: 'Library', field: 'library', sorter: 'string', headerFilter: 'input' },
    { title: 'Stack', field: 'stack', sorter: 'string' },
    { title: 'Items', field: 'items', sorter: 'number', hozAlign: 'right', width: 95 },
    { title: 'Preview Mode', field: 'preview', sorter: 'string' },
    { title: 'License', field: 'license', width: 95 }
  ]
});`,
  },
  {
    id: "tabulator:kpi-table",
    lib: "tabulator",
    slug: "kpi-table",
    chartType: "pagination + progress",
    title: "Paginated Metrics & Progress Grid",
    category: "table",
    domId: "viz-tabulator-kpi-table",
    fullWidth: true,
    description: "Dashboard KPI table with built-in progress bars, pagination, and sorting.",
    docNote: "pagination: 'local' + formatter: 'progress' for inline metric bars.",
    initJs: `new Tabulator(el, {
  layout: 'fitColumns',
  height: '240px',
  pagination: 'local',
  paginationSize: 4,
  data: [
    { service: 'Design Gallery', region: 'us-east', uptime: 99.98, coverage: 96, status: 'Healthy' },
    { service: 'MCP Stdio Server', region: 'local', uptime: 100.0, coverage: 94, status: 'Healthy' },
    { service: 'Static Pages Build', region: 'eu-west', uptime: 99.92, coverage: 100, status: 'Healthy' },
    { service: 'HeroUI Live CSS', region: 'offline', uptime: 99.85, coverage: 82, status: 'Active' },
    { service: 'Refero Styles Cache', region: 'offline', uptime: 99.99, coverage: 91, status: 'Healthy' },
    { service: 'OpenDesign Index', region: 'offline', uptime: 99.95, coverage: 88, status: 'Active' }
  ],
  columns: [
    { title: 'Surface', field: 'service', sorter: 'string' },
    { title: 'Mode', field: 'region', width: 100 },
    { title: 'Uptime %', field: 'uptime', sorter: 'number', hozAlign: 'right', width: 105 },
    { title: 'Coverage', field: 'coverage', formatter: 'progress', formatterParams: { color: ['#2A85FF', '#10B981'] }, width: 150 },
    { title: 'Status', field: 'status', width: 105 }
  ]
});`,
  },
  {
    id: "tabulator:grouped-calc",
    lib: "tabulator",
    slug: "grouped-calc",
    chartType: "groupBy + bottomCalc",
    title: "Grouped Rows & Column Calculations",
    category: "table",
    domId: "viz-tabulator-grouped-calc",
    fullWidth: true,
    description: "Group rows by department with automatic sum/avg footer calculations.",
    docNote: "groupBy: 'dept' paired with bottomCalc: 'sum' | 'avg' and money formatter.",
    initJs: `new Tabulator(el, {
  layout: 'fitColumns',
  height: '250px',
  groupBy: 'dept',
  groupStartOpen: true,
  data: [
    { name: 'Oli Bob', dept: 'Engineering', age: 28, revenue: 12000 },
    { name: 'Mary May', dept: 'Sales', age: 41, revenue: 48000 },
    { name: 'Chris L.', dept: 'Engineering', age: 22, revenue: 9000 },
    { name: 'Margret M.', dept: 'Sales', age: 26, revenue: 33500 }
  ],
  columns: [
    { title: 'Name', field: 'name', sorter: 'string' },
    { title: 'Department', field: 'dept', sorter: 'string' },
    { title: 'Age', field: 'age', sorter: 'number', hozAlign: 'right', bottomCalc: 'avg', bottomCalcParams: { precision: 1 } },
    { title: 'Revenue', field: 'revenue', sorter: 'number', hozAlign: 'right', formatter: 'money', formatterParams: { symbol: '$', precision: 0, thousand: ',' }, bottomCalc: 'sum', bottomCalcFormatter: 'money', bottomCalcFormatterParams: { symbol: '$', precision: 0, thousand: ',' } }
  ]
});`,
  },
  {
    id: "tabulator:tree-data",
    lib: "tabulator",
    slug: "tree-data",
    chartType: "dataTree",
    title: "Nested Tree Data Grid",
    category: "table",
    domId: "viz-tabulator-tree-data",
    fullWidth: true,
    description: "Expandable hierarchical rows with tree-wide sum calculation.",
    docNote: "Set dataTree: true and nest child rows under _children[].",
    initJs: `new Tabulator(el, {
  layout: 'fitColumns',
  height: '240px',
  dataTree: true,
  dataTreeStartExpanded: true,
  data: [
    { name: 'src/', type: 'Folder', size: 142, _children: [
      { name: 'components/', type: 'Folder', size: 84 },
      { name: 'tokens.css', type: 'Stylesheet', size: 18 }
    ] },
    { name: 'vendor/', type: 'Folder', size: 640, _children: [
      { name: 'chart.umd.min.js', type: 'Bundle', size: 204 },
      { name: 'echarts.min.js', type: 'Bundle', size: 436 }
    ] }
  ],
  columns: [
    { title: 'Name', field: 'name', sorter: 'string', widthGrow: 2 },
    { title: 'Type', field: 'type', sorter: 'string' },
    { title: 'Size (KB)', field: 'size', sorter: 'number', hozAlign: 'right', bottomCalc: 'sum' }
  ]
});`,
  },
  {
    id: "tabulator:editable-grid",
    lib: "tabulator",
    slug: "editable-grid",
    chartType: "editor + star + tickCross",
    title: "Inline Editable Cells & Formatters",
    category: "table",
    domId: "viz-tabulator-editable-grid",
    fullWidth: true,
    description: "Click any cell to edit text, numbers, star ratings, or boolean toggles.",
    docNote: "Combine editor: 'input' | 'number' | 'star' | 'tickCross' with formatters.",
    initJs: `new Tabulator(el, {
  layout: 'fitColumns',
  height: '240px',
  data: [
    { name: 'Button', progress: 92, rating: 5, ready: true },
    { name: 'DataGrid', progress: 78, rating: 4, ready: true },
    { name: 'Heatmap', progress: 64, rating: 4, ready: false },
    { name: 'Command', progress: 85, rating: 5, ready: true }
  ],
  columns: [
    { title: 'Component', field: 'name', editor: 'input', validator: 'required' },
    { title: 'Progress', field: 'progress', formatter: 'progress', editor: 'number', editorParams: { min: 0, max: 100 } },
    { title: 'Rating', field: 'rating', formatter: 'star', editor: 'star', hozAlign: 'center', width: 130 },
    { title: 'Ready', field: 'ready', formatter: 'tickCross', editor: 'tickCross', hozAlign: 'center', width: 100 }
  ]
});`,
  },
];

export function findChartExample(library, slug) {
  if (!library) return null;
  if (!slug) {
    const lib = CHART_LIBRARIES.find((l) => l.id === library);
    if (!lib) return null;
    const examples = CHART_EXAMPLES.filter((e) => e.lib === library);
    return { library: lib, example: null, examples };
  }
  const ex = CHART_EXAMPLES.find((e) => e.lib === library && e.slug === slug);
  if (!ex) return null;
  const lib = CHART_LIBRARIES.find((l) => l.id === library);
  return { library: lib, example: ex, examples: [ex] };
}

export function buildChartSnippet(ex, assets = {}) {
  const head = [];
  if (ex.lib === "apexcharts" && assets.apexCss) head.push(`<link rel="stylesheet" href="${assets.apexCss}">`);
  if (ex.lib === "tabulator" && assets.tabCss) head.push(`<link rel="stylesheet" href="${assets.tabCss}">`);
  const scriptMap = {
    chartjs: assets.chartJs || "/assets/starter/vendor/chart.umd.min.js",
    echarts: assets.echartsJs || "/assets/starter/vendor/echarts.min.js",
    apexcharts: assets.apexJs || "/assets/starter/vendor/apexcharts.min.js",
    d3: assets.d3Js || "/assets/starter/vendor/d3.min.js",
    tabulator: assets.tabJs || "/assets/starter/vendor/tabulator.min.js",
  };
  const tag = ex.lib === "chartjs"
    ? `<div style="height:260px"><canvas id="${ex.domId}"></canvas></div>`
    : `<div id="${ex.domId}" style="width:100%;height:260px"></div>`;
  const themeSetup = `function cssColor(v, fb) {
  var p = document.createElement('span'); p.style.color = 'var(' + v + ')'; p.style.display = 'none';
  document.body.appendChild(p); var c = getComputedStyle(p).color; p.remove(); return c || fb;
}
var theme = {
  dark: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  fg: cssColor('--fg', '#18181b'),
  strong: cssColor('--strong', '#09090b'),
  muted: cssColor('--muted', '#71717a'),
  line: cssColor('--line', '#e4e4e7'),
  panel: cssColor('--panel', '#ffffff'),
  panel2: cssColor('--panel2', '#f4f4f5')
};
var el = document.getElementById('${ex.domId}');`;
  return [
    ...head,
    `<script src="${scriptMap[ex.lib]}"></script>`,
    tag,
    `<script>`,
    `(function(){`,
    themeSetup,
    ex.initJs,
    `})();`,
    `</script>`,
  ].join("\n");
}
