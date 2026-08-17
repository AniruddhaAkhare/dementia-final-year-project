import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface ProbabilityRadarProps {
  probabilities?: {
    NonDemented?: number;
    VeryMildDemented?: number;
    MildDemented?: number;
    ModerateDemented?: number;
  };
}

export const ProbabilityRadar: React.FC<ProbabilityRadarProps> = ({
  probabilities = {
    NonDemented: 0.12,
    VeryMildDemented: 0.25,
    MildDemented: 0.58,
    ModerateDemented: 0.05,
  },
}) => {
  const data = [
    { subject: 'Non-Demented', score: (probabilities.NonDemented || 0) * 100 },
    { subject: 'Very Mild', score: (probabilities.VeryMildDemented || 0) * 100 },
    { subject: 'Mild', score: (probabilities.MildDemented || 0) * 100 },
    { subject: 'Moderate', score: (probabilities.ModerateDemented || 0) * 100 },
  ];

  return (
    <div className="w-full h-64 flex flex-col items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="#E2E8F0" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
          <Radar
            name="Probability (%)"
            dataKey="score"
            stroke="#1B4FD8"
            fill="#1B4FD8"
            fillOpacity={0.35}
          />
          <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Probability']} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
