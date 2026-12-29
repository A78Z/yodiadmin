"use client";

import { frenchDate } from "@/lib/french-date";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useAdmin } from "@/components/admin-context";
import { niceTicks } from "@/lib/chart";
import { plural } from "@/lib/plural";
import type { Period, Point } from "@/lib/whatsapp-orders/dashboard";

const HEIGHT = 280;
const MARGIN = { top: 14, right: 14, bottom: 34, left: 58 };
const day = (value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => frenchDate(`${value}T00:00:00Z`, { timeZone: "UTC", ...options });
const label = (point: Point) => point.start === point.end ? day(point.start, { weekday: "long", day: "numeric", month: "long" }) : `Du ${day(point.start)} au ${day(point.end)}`;

// Courbe des ventes encaissées. Dessinée en SVG : une seule série, donc pas de légende, le titre suffit.
export function SalesChart({ series, period }: { series: Point[]; period: Period }) {
  const { money, currency, rate } = useAdmin();
  const total = series.reduce((sum, point) => sum + point.amount, 0);
  const empty = total === 0;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [seen, setSeen] = useState(false); // la courbe se dessine quand on la voit, pas avant

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    const visible = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); visible.disconnect(); } }, { threshold: 0.3 });
    if (box.current) { observer.observe(box.current); visible.observe(box.current); }
    return () => { observer.disconnect(); visible.disconnect(); };
  }, [empty]);
  useEffect(() => setActive(null), [period]);

  const count = series.reduce((sum, point) => sum + point.count, 0);

  const divisor = currency === "USD" && rate ? rate.rate : 1;
  const ticks = niceTicks(Math.max(...series.map(({ amount }) => amount)) / divisor);
  const top = ticks[ticks.length - 1] || 1;
  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (index: number) => MARGIN.left + (index / (series.length - 1)) * innerWidth;
  const y = (value: number) => MARGIN.top + innerHeight * (1 - value / top);
  const line = series.map(({ amount }, index) => `${index ? "L" : "M"}${x(index).toFixed(1)} ${y(amount / divisor).toFixed(1)}`).join("");
  const every = Math.max(1, Math.ceil(series.length / Math.max(2, Math.floor(innerWidth / 84))));
  const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });
  const point = active === null ? null : series[active];

  const locate = (event: PointerEvent<SVGSVGElement>) => {
    const position = event.clientX - event.currentTarget.getBoundingClientRect().left - MARGIN.left;
    setActive(Math.min(series.length - 1, Math.max(0, Math.round((position / innerWidth) * (series.length - 1)))));
  };
  const move = (event: KeyboardEvent) => {
    const last = series.length - 1;
    const next = { ArrowRight: Math.min(last, (active ?? -1) + 1), ArrowLeft: Math.max(0, (active ?? last + 1) - 1), Home: 0, End: last }[event.key];
    if (next !== undefined) { event.preventDefault(); setActive(next); }
    if (event.key === "Escape") setActive(null);
  };

  if (empty) return <div className="vide"><p>Aucune vente encaissée sur cette période. Une commande compte dès qu’elle passe à « Livrée et payée ».</p></div>;

  return (
    <>
      <p className="graphe-total"><strong>{money(total)}</strong> <span>{plural(count, "vente encaissée", "ventes encaissées")}</span></p>
      <div ref={box} className="graphe" tabIndex={0} role="group" aria-label="Courbe des ventes. Utilisez les flèches gauche et droite pour lire chaque point." onKeyDown={move} onBlur={() => setActive(null)}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true" onPointerDown={locate} onPointerMove={locate} onPointerLeave={event => { if (event.pointerType === "mouse") setActive(null); }}>
            {ticks.map(tick => (
              <g key={tick}>
                <line className={tick ? "graphe-grille" : "graphe-base"} x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
                <text x={MARGIN.left - 10} y={y(tick)} dy="0.35em" textAnchor="end">{compact.format(tick)}</text>
              </g>
            ))}
            {series.map(({ start }, index) => (series.length - 1 - index) % every === 0 && (
              <text key={start} x={x(index)} y={HEIGHT - 8} textAnchor={index === series.length - 1 ? "end" : index === 0 ? "start" : "middle"}>{day(start)}</text>
            ))}
            {/* La clé relance le dessin quand la période change, pas à chaque survol. */}
            {seen && <g key={period}>
              <path className="graphe-aire" d={`${line}L${x(series.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} />
              <path className="graphe-ligne" d={line} pathLength={1} />
            </g>}
            {point && active !== null && <>
              <line className="graphe-repere" x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={y(0)} />
              <circle className="graphe-point" cx={x(active)} cy={y(point.amount / divisor)} r={6} />
            </>}
          </svg>
        )}
        {point && active !== null && (
          <div className="bulle" role="status" style={{ left: Math.min(Math.max(x(active), 100), width - 100) }}>
            <strong>{money(point.amount)}</strong><span>{plural(point.count, "vente")}</span><span>{label(point)}</span>
          </div>
        )}
      </div>
      <details className="details">
        <summary>Voir les chiffres</summary>
        <table className="tableau">
          <thead><tr><th scope="col">Date</th><th scope="col">Ventes</th><th scope="col">Montant</th></tr></thead>
          <tbody>{series.filter(({ count }) => count > 0).reverse().map(item => <tr key={item.start}><td data-titre="Date">{label(item)}</td><td data-titre="Ventes">{item.count}</td><td data-titre="Montant">{money(item.amount)}</td></tr>)}</tbody>
        </table>
      </details>
    </>
  );
}
