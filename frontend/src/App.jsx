import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RutaProtegida from './components/RutaProtegida.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import EventsList from './pages/EventsList.jsx';
import EventDetail from './pages/EventDetail.jsx';
import CreateEvent from './pages/CreateEvent.jsx';
import MyInscriptions from './pages/MyInscriptions.jsx';
import EventAttendance from './pages/EventAttendance.jsx';
import MyReports from './pages/MyReports.jsx';
import GlobalReports from './pages/GlobalReports.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Register />} />

      <Route element={<Layout />}>
        <Route index element={<EventsList />} />
        <Route
          path="eventos/nuevo"
          element={
            <RutaProtegida roles={['organizador', 'administrador']}>
              <CreateEvent />
            </RutaProtegida>
          }
        />
        <Route path="eventos/:id" element={<EventDetail />} />
        <Route
          path="mis-inscripciones"
          element={
            <RutaProtegida>
              <MyInscriptions />
            </RutaProtegida>
          }
        />
        <Route
          path="asistencia"
          element={
            <RutaProtegida roles={['organizador', 'administrador']}>
              <EventAttendance />
            </RutaProtegida>
          }
        />
        <Route
          path="reportes"
          element={
            <RutaProtegida>
              <MyReports />
            </RutaProtegida>
          }
        />
        <Route
          path="reportes/global"
          element={
            <RutaProtegida roles={['administrador']}>
              <GlobalReports />
            </RutaProtegida>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
