import { createTheme } from '@mui/material/styles';

// Modern palette: teal + indigo accents, warm neutrals
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#2cb1bc' }, // teal
    secondary: { main: '#5c6ac4' }, // indigo
    background: {
      default: '#f7f7fb',
      paper: '#ffffff',
    },
    text: {
      primary: '#1f2937',
      secondary: '#6b7280',
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif',
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { 
          textTransform: 'none', 
          borderRadius: 10, 
          fontWeight: 600,
          '&.MuiButton-contained': {
            boxShadow: 'none',
            '&:hover': {
              backgroundColor: '#1a9aa6', // Darker teal for hover
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              '& .MuiButton-label': {
                color: '#ffffff' // Keep text color white on hover
              }
            }
          }
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 16 },
      },
    },
  },
});

export default theme;
