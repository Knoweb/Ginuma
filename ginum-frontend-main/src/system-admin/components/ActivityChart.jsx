import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';

import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

const dayFormatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' });
function dayKey(value) {
  const parts = dayFormatter.formatToParts(new Date(value));
  const get = type => parts.find(part => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function ActivityChart({ activities = [], incomplete = false }) {
  const today = dayKey(Date.now());
  const todayUtc = Date.parse(`${today}T00:00:00Z`);
  const days = Array.from({ length: 7 }, (_, i) => new Date(todayUtc - (6 - i) * 86400000).toISOString().slice(0, 10));
  const counts = new Map(days.map(day => [day, 0]));
  for (const activity of activities) {
    if (!activity.reviewedAt || !Number.isFinite(Date.parse(activity.reviewedAt))) continue;
    const key = dayKey(activity.reviewedAt);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  }
  const data = {
    labels: days.map(day => `${day.slice(8)}/${day.slice(5)}`),
    datasets: [
      {
        label: 'Available activity records',
        data: days.map(day => counts.get(day)),
        borderColor: '#1A335A',
        backgroundColor: 'rgba(144, 200, 236, 0.28)',
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: '#1A335A',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,

    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: true,
      },
    },

    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0,
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <section className="content-card">
      <h2>System Activity Overview</h2>
      <p>Last 7 days (Sri Lanka time): saved request submissions, latest reviews and current-session status actions.</p>
      <p>Not a total system activity count or complete history. {incomplete ? 'Some request data is unavailable or loading; counts are incomplete.' : 'Zero means no available activity records for that date.'}</p>

      <div style={{ height: '300px' }}>
        <Line data={data} options={options} role="img" aria-label="Available activity records over the last seven days" />
      </div>
    </section>
  );
}

export default ActivityChart;