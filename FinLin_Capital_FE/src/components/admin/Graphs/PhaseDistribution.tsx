import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

export const data = {
  labels: ["Phase-I", "Phase-II", "Phase-III"],
  datasets: [
    {
      data: [12, 19, 3],
      backgroundColor: [
        "rgba(255, 99, 132, 0.2)",
        "rgba(54, 162, 235, 0.2)",
        "rgba(255, 206, 86, 0.2)",
      ],
      borderColor: [
        "rgba(255, 99, 132, 1)",
        "rgba(54, 162, 235, 1)",
        "rgba(255, 206, 86, 1)",
      ],
      borderWidth: 1,
    },
  ],
};

const PhaseDistribution = ({
  data: phaseData,
}: {
  data: [number, number, number];
}) => {
  return (
    <div className="flex items-center justify-center h-80">
      <Doughnut
        data={{
          ...data,
          datasets: [
            {
              ...data.datasets[0],
              data: phaseData, // ✅ overwrite data here
            },
          ],
        }}
      />
    </div>
  );
};

export default PhaseDistribution;
