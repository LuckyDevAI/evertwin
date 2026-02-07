import { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface MetricData {
  id: string;
  type: string;
  value: any;
  unit: string;
  recordedAt: string;
}

interface HealthMetricsChartProps {
  metrics: MetricData[];
}

const METRIC_LABELS: Record<string, string> = {
  weight: "Peso",
  blood_pressure: "Pressione",
  blood_pressure_systolic: "Pressione Sistolica",
  blood_pressure_diastolic: "Pressione Diastolica",
  heart_rate: "Battito Cardiaco",
  temperature: "Temperatura",
  glucose: "Glicemia",
  blood_sugar: "Glicemia",
  oxygen: "Ossigeno",
  oxygen_saturation: "Saturazione O₂",
};

const METRIC_COLORS: Record<string, string> = {
  weight: "hsl(200, 80%, 60%)",
  blood_pressure: "hsl(0, 70%, 60%)",
  blood_pressure_systolic: "hsl(0, 70%, 60%)",
  blood_pressure_diastolic: "hsl(30, 70%, 60%)",
  heart_rate: "hsl(340, 80%, 60%)",
  temperature: "hsl(40, 80%, 60%)",
  glucose: "hsl(270, 70%, 60%)",
  blood_sugar: "hsl(270, 70%, 60%)",
  oxygen: "hsl(160, 70%, 50%)",
  oxygen_saturation: "hsl(160, 70%, 50%)",
};

const HealthMetricsChart = ({ metrics }: HealthMetricsChartProps) => {
  const availableTypes = useMemo(() => {
    const types = new Set(metrics.map((m) => m.type));
    return Array.from(types);
  }, [metrics]);

  const [selectedType, setSelectedType] = useState<string>(availableTypes[0] || "weight");

  const chartData = useMemo(() => {
    return metrics
      .filter((m) => m.type === selectedType && m.value != null && !isNaN(Number(m.value)))
      .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())
      .map((m) => ({
        date: new Date(m.recordedAt).toLocaleDateString("it-IT", { day: "2-digit", month: "short" }),
        value: Number(m.value),
        fullDate: new Date(m.recordedAt).toLocaleDateString("it-IT"),
      }));
  }, [metrics, selectedType]);

  const stats = useMemo(() => {
    if (chartData.length === 0) return null;
    const values = chartData.map((d) => d.value);
    const latest = values[values.length - 1];
    const previous = values.length > 1 ? values[values.length - 2] : latest;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const diff = latest - previous;
    return { latest, min, max, avg, diff };
  }, [chartData]);

  const unit = metrics.find((m) => m.type === selectedType)?.unit || "";
  const color = METRIC_COLORS[selectedType] || "hsl(var(--primary))";

  if (availableTypes.length === 0) {
    return (
      <div className="p-6 rounded-xl bg-secondary/30 border border-border text-center">
        <p className="text-sm text-muted-foreground">
          Aggiungi metriche per visualizzare i grafici
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Type selector */}
      <div className="flex items-center gap-3">
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-[180px] bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {availableTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {METRIC_LABELS[type] || type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {stats && (
          <div className="flex items-center gap-1 text-sm">
            {stats.diff > 0 ? (
              <TrendingUp className="h-4 w-4 text-green-400" />
            ) : stats.diff < 0 ? (
              <TrendingDown className="h-4 w-4 text-red-400" />
            ) : (
              <Minus className="h-4 w-4 text-muted-foreground" />
            )}
            <span className={stats.diff > 0 ? "text-green-400" : stats.diff < 0 ? "text-red-400" : "text-muted-foreground"}>
              {stats.diff > 0 ? "+" : ""}{stats.diff.toFixed(1)} {unit}
            </span>
          </div>
        )}
      </div>

      {/* Chart */}
      {chartData.length > 1 ? (
        <div className="p-4 rounded-xl bg-card border border-border">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <defs>
                <linearGradient id={`gradient-${selectedType}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                stroke="hsl(var(--border))"
              />
              <YAxis
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                stroke="hsl(var(--border))"
                domain={["auto", "auto"]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                labelStyle={{ color: "hsl(var(--foreground))" }}
                formatter={(value: number) => [`${value} ${unit}`, METRIC_LABELS[selectedType] || selectedType]}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                fill={`url(#gradient-${selectedType})`}
                dot={{ r: 3, fill: color }}
                activeDot={{ r: 5, fill: color }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : chartData.length === 1 ? (
        <div className="p-6 rounded-xl bg-card border border-border text-center">
          <p className="text-2xl font-bold">{chartData[0].value} {unit}</p>
          <p className="text-xs text-muted-foreground mt-1">{chartData[0].fullDate}</p>
          <p className="text-xs text-muted-foreground mt-2">Aggiungi più dati per vedere il grafico</p>
        </div>
      ) : (
        <div className="p-6 rounded-xl bg-secondary/30 border border-border text-center">
          <p className="text-sm text-muted-foreground">Nessun dato per questa metrica</p>
        </div>
      )}

      {/* Stats cards */}
      {stats && chartData.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          <div className="p-3 rounded-lg bg-secondary/30 border border-border text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Ultimo</p>
            <p className="font-bold text-sm">{stats.latest.toFixed(1)}</p>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Media</p>
            <p className="font-bold text-sm">{stats.avg.toFixed(1)}</p>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Min</p>
            <p className="font-bold text-sm">{stats.min.toFixed(1)}</p>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Max</p>
            <p className="font-bold text-sm">{stats.max.toFixed(1)}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthMetricsChart;
