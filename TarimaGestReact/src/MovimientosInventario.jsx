
import { useEffect, useState } from 'react';

const API = 'https://tarimages.somee.com/api';

export default function MovimientosInventario() {
  const [movimientos, setMovimientos] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarMovimientos();
  }, []);

  async function cargarMovimientos() {
    try {
      setCargando(true);

      const respuesta = await fetch(`${API}/movimientos-inventario`);

      if (!respuesta.ok) {
        throw new Error('No se pudieron consultar los movimientos.');
      }

      const datos = await respuesta.json();
      setMovimientos(datos);
      setMensaje('');
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2>Movimientos de inventario</h2>
      <p>Consulte las entradas y salidas de tarimas y madera del inventario.</p>

      {mensaje && (
        <p style={{ padding: '10px', background: '#f0f0f0', borderRadius: '6px' }}>
          {mensaje}
        </p>
      )}

      <button onClick={cargarMovimientos} disabled={cargando}>
        {cargando ? 'Cargando...' : 'Actualizar movimientos'}
      </button>

      {cargando ? (
        <p>Cargando movimientos...</p>
      ) : movimientos.length === 0 ? (
        <p>No hay movimientos registrados.</p>
      ) : (
        <div style={{ overflowX: 'auto', marginTop: '20px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Producto</th>
                <th>Tipo</th>
                <th>Cantidad</th>
                <th>Fecha</th>
                <th>Referencia</th>
                <th>Observaciones</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.map(m => (
                <tr key={m.idMovimiento}>
                  <td>{m.idMovimiento}</td>
                  <td>{m.nombreProducto}</td>
                  <td>{m.tipoMovimiento}</td>
                  <td>{m.cantidad}</td>
                  <td>
                    {new Date(m.fechaMovimiento).toLocaleDateString('es-CR')}
                  </td>
                  <td>{m.referencia || '—'}</td>
                  <td>{m.observaciones || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
