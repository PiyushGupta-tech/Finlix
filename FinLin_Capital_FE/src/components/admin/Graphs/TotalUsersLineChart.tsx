"use client";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
);

const chartOptions = {
  responsive: true,
  plugins: {
    legend: {
      position: "bottom" as const,
    },
  },
};

interface LineChartProps {
  data: Array<Record<string, number>>;
}

export default function LineChart({ data }: LineChartProps) {
  const dataset = data[0] ?? {};
  const labels = Object.keys(dataset);
  const values = Object.values(dataset);

  const formattedData = {
    labels,
    datasets: [
      {
        label: "Active Users",
        data: values,
        borderColor: "rgb(53, 162, 235)",
        backgroundColor: "rgba(53, 162, 235, 0.5)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  return (
    <div className="h-max w-full">
      <Line options={chartOptions} data={formattedData} />
    </div>
  );
}
