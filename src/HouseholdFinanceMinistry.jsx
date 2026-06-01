import { useState, useEffect, useRef } from "react";

const CURRENCY_RATES = { JPY: 1, TWD: 0.21, USD: 0.0065 };
const CURRENCY_SYMBOLS = { JPY: "¥", TWD: "NT$", USD: "$" };
const CURRENCY_LABELS = { JPY: "日圓 JPY", TWD: "台幣 TWD", USD: "美元 USD" };

function fmt(val, currency) {
  const rate = CURRENCY_RATES[currency];
  const sym = CURRENCY_SYMBOLS[currency];
  const converted = val * rate;
  if (currency === "JPY") return sym + Math.round(converted).toLocaleString();
  if (currency === "USD") return sym + converted.toFixed(2);
  return sym + Math.round(converted).toLocaleString();
}

const DEFAULT_SETTINGS = {
  householdName: "Ministry of Household Finance",
  member1: "陳 大人",
  member1role: "第一財務大臣",
  member2: "林 大人",
  member2role: "第二財務大臣",
  currency: "JPY",
  savingsGoal: 180000,
};

const CATEGORIES = [
  { key: "rent",    label: "住居・租金",   color: "#5DCAA5", budget: 120000, spent: 120000 },
  { key: "food",    label: "飲食・食材",   color: "#E8D08A", budget: 80000,  spent: 68200 },
  { key: "transit", label: "交通",         color: "#85B7EB", budget: 35000,  spent: 41000 },
  { key: "fun",     label: "娛樂・外食",   color: "#ED93B1", budget: 40000,  spent: 36800 },
  { key: "subs",    label: "通訊・訂閱",   color: "#AFA9EC", budget: 28000,  spent: 24600 },
  { key: "other",   label: "其他",         color: "#888780", budget: 25000,  spent: 21800 },
];

const LEDGER = [
  { date: "06/01", desc: "Suica 交通費",      who: 1, type: "out", amt: 3240 },
  { date: "06/01", desc: "薪資入帳",           who: 2, type: "in",  amt: 280000 },
  { date: "05/31", desc: "AEON 食材購買",      who: 2, type: "out", amt: 8760 },
  { date: "05/30", desc: "電費",               who: 1, type: "out", amt: 12500 },
  { date: "05/29", desc: "Netflix / Disney+",  who: 1, type: "out", amt: 2980 },
  { date: "05/28", desc: "外食・居酒屋",       who: 0, type: "out", amt: 6400 },
  { date: "05/28", desc: "薪資入帳",           who: 1, type: "in",  amt: 300000 },
  { date: "05/27", desc: "Amazon 購物",        who: 2, type: "out", amt: 4200 },
];

const TREND = {
  labels: ["1月","2月","3月","4月","5月","6月"],
  income:  [520000,545000,560000,555000,580000,580000],
  expense: [298000,320000,285000,340000,295000,312400],
};

const MEMBER1_SPENT = 187200;
const MEMBER2_SPENT = 125200;
const TOTAL_INCOME  = 580000;
const TOTAL_EXPENSE = 312400;
const SURPLUS       = TOTAL_INCOME - TOTAL_EXPENSE;
const SAVINGS_GOAL  = 180000;
const DISPOSABLE    = SURPLUS - SAVINGS_GOAL;

// ── Mini bar chart using SVG ──────────────────────────────────────────────────
function TrendBars({ currency }) {
  const W = 620, H = 100, PAD = 32, BAR_W = 28, GAP = 8;
  const maxVal = Math.max(...TREND.income);
  const scale = (v) => H - PAD - (v / maxVal) * (H - PAD - 8);
  const groupW = BAR_W * 2 + GAP;
  const step = (W - 40) / 6;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      {TREND.labels.map((lbl, i) => {
        const cx = 24 + i * step + step / 2;
        const x1 = cx - BAR_W - GAP / 2;
        const x2 = cx + GAP / 2;
        return (
          <g key={i}>
            <rect x={x1} y={scale(TREND.income[i])} width={BAR_W} height={H - PAD - scale(TREND.income[i])} fill="rgba(93,202,165,0.65)" rx="2" />
            <rect x={x2} y={scale(TREND.expense[i])} width={BAR_W} height={H - PAD - scale(TREND.expense[i])} fill="rgba(224,85,85,0.55)" rx="2" />
            <text x={cx} y={H - 4} textAnchor="middle" fontSize="9" fill="#7A6230">{lbl}</text>
          </g>
        );
      })}
      <line x1={20} y1={H - PAD} x2={W - 10} y2={H - PAD} stroke="rgba(201,168,76,0.15)" strokeWidth="1" />
    </svg>
  );
}

// ── Donut chart ───────────────────────────────────────────────────────────────
function DonutChart({ currency }) {
  const total = CATEGORIES.reduce((s, c) => s + c.spent, 0);
  let cursor = 0;
  const slices = CATEGORIES.map((c) => {
    const pct = c.spent / total;
    const start = cursor;
    cursor += pct * 2 * Math.PI;
    return { ...c, pct, start, end: cursor };
  });
  const R = 54, r = 32, cx = 70, cy = 70;
  function arc(s, e, big) {
    const x1 = cx + R * Math.cos(s - Math.PI / 2);
    const y1 = cy + R * Math.sin(s - Math.PI / 2);
    const x2 = cx + R * Math.cos(e - Math.PI / 2);
    const y2 = cy + R * Math.sin(e - Math.PI / 2);
    const ix1 = cx + r * Math.cos(e - Math.PI / 2);
    const iy1 = cy + r * Math.sin(e - Math.PI / 2);
    const ix2 = cx + r * Math.cos(s - Math.PI / 2);
    const iy2 = cy + r * Math.sin(s - Math.PI / 2);
    const lg = big ? 1 : 0;
    return `M${x1},${y1} A${R},${R},0,${lg},1,${x2},${y2} L${ix1},${iy1} A${r},${r},0,${lg},0,${ix2},${iy2} Z`;
  }
  return (
    <svg viewBox="0 0 140 140" style={{ width: 140, height: 140, flexShrink: 0 }}>
      {slices.map((s) => (
        <path key={s.key} d={arc(s.start, s.end, s.pct > 0.5 ? 1 : 0)} fill={s.color} opacity="0.85" />
      ))}
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="10" fill="#C9A84C" fontFamily="serif">合計</text>
      <text x={cx} y={cy + 9} textAnchor="middle" fontSize="9" fill="#E8D08A">{fmt(total, currency)}</text>
    </svg>
  );
}

// ── Settings tab ──────────────────────────────────────────────────────────────
function SettingsTab({ settings, setSettings }) {
  const [local, setLocal] = useState(settings);
  const save = () => setSettings(local);
  const field = (label, key) => (
    <div style={{ marginBottom: 14 }}>
      <div style={styles.inputLabel}>{label}</div>
      <input
        value={local[key]}
        onChange={e => setLocal({ ...local, [key]: e.target.value })}
        style={styles.input}
      />
    </div>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
      <div style={styles.panel}>
        <div style={styles.panelTitle}>⚙ 基本設定</div>
        <div style={{ padding: 16 }}>
          {field("家庭名稱", "householdName")}
          {field("大臣 1 名稱", "member1")}
          {field("大臣 1 職稱", "member1role")}
          {field("大臣 2 名稱", "member2")}
          {field("大臣 2 職稱", "member2role")}
        </div>
      </div>
      <div style={styles.panel}>
        <div style={styles.panelTitle}>💴 貨幣與財政目標</div>
        <div style={{ padding: 16 }}>
          <div style={{ marginBottom: 14 }}>
            <div style={styles.inputLabel}>主要顯示貨幣</div>
            {["JPY","TWD","USD"].map(c => (
              <label key={c} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, cursor: "pointer" }}>
                <div style={{
                  width: 16, height: 16, borderRadius: "50%", border: "1.5px solid #7A6230",
                  background: local.currency === c ? "#C9A84C" : "transparent",
                  transition: "background 0.2s"
                }} onClick={() => setLocal({ ...local, currency: c })} />
                <span style={{ fontSize: 13, color: "#E8D08A" }}>{CURRENCY_LABELS[c]}</span>
              </label>
            ))}
          </div>
          <div style={styles.inputLabel}>每月儲蓄目標 (JPY)</div>
          <input
            type="number"
            value={local.savingsGoal}
            onChange={e => setLocal({ ...local, savingsGoal: Number(e.target.value) })}
            style={styles.input}
          />
          <div style={{ marginTop: 6, fontSize: 11, color: "#7A6230" }}>
            ≈ {fmt(local.savingsGoal, "TWD")} / {fmt(local.savingsGoal, "USD")}
          </div>
        </div>
      </div>
      <div style={{ gridColumn: "1/-1", textAlign: "center" }}>
        <button onClick={save} style={styles.goldBtn}>⚜ 儲存設定</button>
        <div style={{ fontSize: 11, color: "#7A6230", marginTop: 8, letterSpacing: 1 }}>
          ※ 連接 Firebase 後，設定將雲端同步
        </div>
      </div>
    </div>
  );
}

// ── Split calculator ──────────────────────────────────────────────────────────
function SplitTab({ settings }) {
  const { currency, member1, member2 } = settings;
  const [p1, setP1] = useState(MEMBER1_SPENT);
  const [p2, setP2] = useState(MEMBER2_SPENT);
  const total = p1 + p2;
  const half  = total / 2;
  const diff  = Math.abs(p1 - p2) / 2;
  const debtor  = p1 > p2 ? member2 : member1;
  const creditor = p1 > p2 ? member1 : member2;

  return (
    <div style={styles.panel}>
      <div style={styles.panelTitle}>⚖ 財務均衡令 · 分攤計算機</div>
      <div style={{ padding: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 16 }}>
          {[
            { label: member1, val: p1, set: setP1 },
            { label: member2, val: p2, set: setP2 },
          ].map(({ label, val, set }) => (
            <div key={label}>
              <div style={styles.inputLabel}>{label} · 本月支出 (JPY)</div>
              <input type="number" value={val} onChange={e => set(Number(e.target.value))} style={styles.input} />
              <div style={{ fontSize: 11, color: "#7A6230", marginTop: 4 }}>
                ≈ {currency !== "JPY" ? fmt(val, currency) : ""}
              </div>
            </div>
          ))}
        </div>

        <div style={{ ...styles.splitBox, marginTop: 0 }}>
          <div style={{ fontSize: 10, letterSpacing: 3, color: "#7A6230", fontFamily: "serif", marginBottom: 12 }}>⚜ 裁定結果</div>
          <Row label="合計支出" val={fmt(total, currency)} />
          <Row label="各應負擔" val={fmt(half, currency)} />
          <div style={{ height: 1, background: "rgba(201,168,76,0.15)", margin: "8px 0" }} />
          {diff < 1
            ? <Row label="完全均衡" val="無需調整" accent />
            : <Row label={`${debtor} 應還 ${creditor}`} val={fmt(diff, currency)} accent big />
          }
          {currency !== "JPY" && diff >= 1 && (
            <div style={{ fontSize: 11, color: "#7A6230", marginTop: 6 }}>
              ≈ ¥{Math.round(diff).toLocaleString()} JPY
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, val, accent, big }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
      <span style={{ fontSize: 13, color: accent ? "#C9A84C" : "#E8D08A" }}>{label}</span>
      <span style={{ fontSize: big ? 16 : 13, color: "#E8D08A", fontFamily: "serif" }}>{val}</span>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = {
  panel: {
    background: "rgba(0,0,0,0.4)",
    border: "1px solid #7A6230",
    borderRadius: 4,
    overflow: "hidden",
  },
  panelTitle: {
    padding: "10px 16px",
    background: "rgba(201,168,76,0.08)",
    borderBottom: "1px solid #7A6230",
    fontSize: 11,
    letterSpacing: 2,
    color: "#C9A84C",
    fontFamily: "serif",
  },
  inputLabel: {
    fontSize: 10,
    letterSpacing: 2,
    color: "#7A6230",
    fontFamily: "serif",
    marginBottom: 6,
  },
  input: {
    width: "100%",
    background: "rgba(0,0,0,0.4)",
    border: "1px solid #7A6230",
    borderRadius: 3,
    padding: "8px 12px",
    color: "#E8D08A",
    fontFamily: "serif",
    fontSize: 14,
    outline: "none",
  },
  goldBtn: {
    background: "rgba(201,168,76,0.15)",
    border: "1px solid #7A6230",
    color: "#C9A84C",
    fontFamily: "serif",
    fontSize: 12,
    letterSpacing: 2,
    padding: "10px 32px",
    borderRadius: 3,
    cursor: "pointer",
  },
  splitBox: {
    background: "rgba(201,168,76,0.06)",
    border: "1px solid rgba(201,168,76,0.2)",
    borderRadius: 4,
    padding: "12px 14px",
    marginTop: 12,
  },
};

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const { currency, member1, member2, member1role, member2role, householdName } = settings;
  const [tab, setTab] = useState("overview");

  const TABS = [
    { id: "overview", label: "總覽" },
    { id: "ledger",   label: "帳目" },
    { id: "budget",   label: "預算" },
    { id: "split",    label: "分攤計算" },
    { id: "settings", label: "⚙ 設定" },
  ];

  const maxSpent = Math.max(...CATEGORIES.map(c => c.spent));

  return (
    <div style={{
      background: "linear-gradient(160deg,#1C160E 0%,#2A2018 40%,#1A160C 100%)",
      minHeight: 600,
      fontFamily: "'Georgia', serif",
      color: "#E8D08A",
      position: "relative",
    }}>
      {/* grid overlay */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        backgroundImage: "repeating-linear-gradient(0deg,transparent,transparent 39px,rgba(201,168,76,0.05) 40px),repeating-linear-gradient(90deg,transparent,transparent 39px,rgba(201,168,76,0.05) 40px)",
      }} />

      {/* Header */}
      <div style={{ background: "rgba(10,8,4,0.7)", borderBottom: "1px solid #7A6230", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 40, height: 40, border: "1.5px solid #C9A84C", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, background: "rgba(201,168,76,0.1)" }}>⚜</div>
          <div>
            <div style={{ fontFamily: "serif", fontSize: 16, fontWeight: 700, color: "#C9A84C", letterSpacing: 2 }}>{householdName}</div>
            <div style={{ fontSize: 10, color: "#7A6230", letterSpacing: 3 }}>IMPERIAL TREASURY · FAMILY EXCHEQUER</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 14, color: "#E8D08A", fontFamily: "serif" }}>June 2026</div>
          <div style={{ fontSize: 10, color: "#7A6230", letterSpacing: 1 }}>
            主幣: {CURRENCY_LABELS[currency]}
          </div>
        </div>
      </div>

      {/* Nav */}
      <div style={{ display: "flex", background: "rgba(0,0,0,0.3)", borderBottom: "1px solid #7A6230", padding: "0 24px", gap: 4 }}>
        {TABS.map(t => (
          <div key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "10px 18px",
            fontSize: 11,
            letterSpacing: 2,
            fontFamily: "serif",
            color: tab === t.id ? "#C9A84C" : "#7A6230",
            cursor: "pointer",
            borderBottom: tab === t.id ? "2px solid #C9A84C" : "2px solid transparent",
            transition: "all 0.2s",
          }}>
            {t.label.toUpperCase()}
          </div>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: "20px 24px" }}>

        {/* ── OVERVIEW ── */}
        {tab === "overview" && (
          <>
            {/* Stat cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 20 }}>
              {[
                { label: "本月收入", val: fmt(TOTAL_INCOME, currency), color: "#2E7D52", sub: "兩人合計" },
                { label: "本月支出", val: fmt(TOTAL_EXPENSE, currency), color: "#7D2E2E", sub: "共 18 筆" },
                { label: "本月盈餘", val: fmt(SURPLUS, currency), color: "#2E5A7D", sub: `盈餘率 ${((SURPLUS/TOTAL_INCOME)*100).toFixed(1)}%` },
                { label: "可支配娛樂費", val: fmt(DISPOSABLE, currency), color: "#6B4E7D", sub: "扣除儲蓄後" },
              ].map(s => (
                <div key={s.label} style={{ background: "rgba(0,0,0,0.4)", border: "1px solid #7A6230", borderRadius: 4, padding: "14px 16px", borderTop: `2px solid ${s.color}` }}>
                  <div style={{ fontSize: 9, letterSpacing: 2.5, color: "#7A6230", marginBottom: 6, fontFamily: "serif" }}>{s.label}</div>
                  <div style={{ fontSize: 20, fontFamily: "serif", fontWeight: 700, color: "#C9A84C" }}>{s.val}</div>
                  <div style={{ fontSize: 10, color: "#7A6230", marginTop: 4 }}>{s.sub}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              {/* Categories */}
              <div style={styles.panel}>
                <div style={styles.panelTitle}>支出分類</div>
                <div style={{ padding: "14px 16px", display: "flex", gap: 12, alignItems: "center" }}>
                  <DonutChart currency={currency} />
                  <div style={{ flex: 1 }}>
                    {CATEGORIES.map(c => (
                      <div key={c.key} style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: c.color, marginRight: 8, flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: "#E8D08A", flex: 1 }}>{c.label}</span>
                        <div style={{ width: 60, height: 3, background: "rgba(255,255,255,0.08)", borderRadius: 2, margin: "0 8px" }}>
                          <div style={{ width: `${(c.spent/maxSpent)*100}%`, height: "100%", background: c.color, borderRadius: 2 }} />
                        </div>
                        <span style={{ fontSize: 12, color: "#C9A84C", fontFamily: "serif", minWidth: 64, textAlign: "right" }}>{fmt(c.spent, currency)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Members */}
              <div style={styles.panel}>
                <div style={styles.panelTitle}>財務大臣 · 各員紀錄</div>
                <div style={{ padding: 16 }}>
                  {[
                    { name: member1, role: member1role, spent: MEMBER1_SPENT, color: "#85B7EB", initials: member1.charAt(0) },
                    { name: member2, role: member2role, spent: MEMBER2_SPENT, color: "#ED93B1", initials: member2.charAt(0) },
                  ].map(m => (
                    <div key={m.name} style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", border: "1.5px solid #7A6230", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontFamily: "serif", background: "rgba(255,255,255,0.05)", color: m.color, flexShrink: 0 }}>
                        {m.initials}
                      </div>
                      <div style={{ flex: 1, marginLeft: 10 }}>
                        <div style={{ fontSize: 13, color: "#E8D08A" }}>{m.name}</div>
                        <div style={{ fontSize: 10, color: "#7A6230" }}>{m.role}</div>
                      </div>
                      <div style={{ width: 80, height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, margin: "0 10px" }}>
                        <div style={{ width: `${(m.spent/TOTAL_EXPENSE)*100}%`, height: "100%", background: m.color, borderRadius: 2 }} />
                      </div>
                      <span style={{ fontSize: 13, color: "#C9A84C", fontFamily: "serif", minWidth: 80, textAlign: "right" }}>{fmt(m.spent, currency)}</span>
                    </div>
                  ))}

                  {/* Quick split preview */}
                  <div style={styles.splitBox}>
                    <div style={{ fontSize: 10, letterSpacing: 3, color: "#7A6230", fontFamily: "serif", marginBottom: 10 }}>⚖ 均衡快覽</div>
                    <Row label="各應負擔" val={fmt(TOTAL_EXPENSE / 2, currency)} />
                    <div style={{ height: 1, background: "rgba(201,168,76,0.15)", margin: "6px 0" }} />
                    <Row label={`${member2} 應還`} val={fmt(Math.abs(MEMBER1_SPENT - MEMBER2_SPENT) / 2, currency)} accent big />
                  </div>
                </div>
              </div>
            </div>

            {/* Trend chart */}
            <div style={styles.panel}>
              <div style={styles.panelTitle}>
                收支走勢 · 近六月
                <span style={{ marginLeft: "auto", display: "flex", gap: 12, fontSize: 10 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 1, background: "rgba(93,202,165,0.65)", display: "inline-block" }} />收入</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 1, background: "rgba(224,85,85,0.55)", display: "inline-block" }} />支出</span>
                </span>
              </div>
              <div style={{ padding: "12px 16px 8px" }}>
                <TrendBars currency={currency} />
              </div>
            </div>
          </>
        )}

        {/* ── LEDGER ── */}
        {tab === "ledger" && (
          <div style={styles.panel}>
            <div style={styles.panelTitle}>皇家帳目 · 流水記錄</div>
            <div style={{ padding: 16 }}>
              {LEDGER.map((row, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid rgba(201,168,76,0.1)" }}>
                  <span style={{ fontSize: 11, color: "#7A6230", minWidth: 40 }}>{row.date}</span>
                  <span style={{ flex: 1, fontSize: 13, color: "#E8D08A", margin: "0 10px" }}>
                    {row.desc}
                    <span style={{ fontSize: 10, color: "#7A6230", marginLeft: 6 }}>
                      {row.who === 0 ? `【${member1}・${member2}】` : row.who === 1 ? `【${member1}】` : `【${member2}】`}
                    </span>
                  </span>
                  <span style={{ fontFamily: "serif", fontSize: 13, color: row.type === "in" ? "#55B87A" : "#E05555" }}>
                    {row.type === "in" ? "+" : "−"} {fmt(row.amt, currency)}
                  </span>
                </div>
              ))}
              <div style={{ marginTop: 16, fontSize: 11, color: "#7A6230", letterSpacing: 1, textAlign: "center" }}>
                ※ 連接 Google Sheets 後，帳目將自動同步
              </div>
            </div>
          </div>
        )}

        {/* ── BUDGET ── */}
        {tab === "budget" && (
          <div style={styles.panel}>
            <div style={styles.panelTitle}>本月預算執行狀況</div>
            <div style={{ padding: 16 }}>
              {[...CATEGORIES, { key: "savings", label: "儲蓄目標", color: "#55B87A", budget: SAVINGS_GOAL, spent: SAVINGS_GOAL }].map(c => {
                const pct = Math.min((c.spent / c.budget) * 100, 100);
                const over = c.spent > c.budget;
                return (
                  <div key={c.key} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 11 }}>
                      <span style={{ color: "#E8D08A" }}>{c.label}</span>
                      <span style={{ color: over ? "#E05555" : "#7A6230" }}>
                        {fmt(c.spent, currency)} / {fmt(c.budget, currency)}
                        {over && " ⚠"}
                      </span>
                    </div>
                    <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: over ? "#E05555" : c.color, borderRadius: 3, transition: "width 0.4s" }} />
                    </div>
                    {over && <div style={{ fontSize: 10, color: "#E05555", marginTop: 3, letterSpacing: 1 }}>超出 {fmt(c.spent - c.budget, currency)}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SPLIT ── */}
        {tab === "split" && <SplitTab settings={settings} />}

        {/* ── SETTINGS ── */}
        {tab === "settings" && <SettingsTab settings={settings} setSettings={setSettings} />}

      </div>
    </div>
  );
}
