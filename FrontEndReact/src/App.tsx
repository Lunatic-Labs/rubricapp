import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './View/Login/Login';
import ErrorBoundary from './View/Components/ErrorBoundary';
import './SBStyles.css';

function App() {
  return (
    <div className='app-body'>
      <ErrorBoundary>
        <BrowserRouter>
          <Routes>
            <Route path='*' element={<Navigate to='/'/>} />
            <Route path='/' element={<Login/>} />
          </Routes>
        </BrowserRouter>
      </ErrorBoundary>
    </div>
  );
}
export const apiUrl = import.meta.env.VITE_API_URL;
export default App;
