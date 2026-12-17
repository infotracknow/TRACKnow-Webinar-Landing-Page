import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './registrations.css';
import Registrations from './Registrations.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Registrations />
  </StrictMode>,
);
