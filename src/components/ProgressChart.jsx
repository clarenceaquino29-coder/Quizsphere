import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

const data = [
  { day: 'Mon', score: 60 },
  { day: 'Tue', score: 65 },
  { day: 'Wed', score: 70 },
  { day: 'Thu', score: 75 },
  { day: 'Fri', score: 80 },
]

export default function ProgressChart() {
  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Weekly Progress</Typography>
      <Box sx={{ height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="day" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Line type="monotone" dataKey="score" stroke="#2cb1bc" strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
