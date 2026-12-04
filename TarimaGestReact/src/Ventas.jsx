
import { useEffect, useState } from 'react';

const API = 'https://tarimages.somee.com/api';

export default function Ventas() {
  const [pedidos, setPedidos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [idPedido, setIdPedido] = useState('');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    try {
      const [respuestaPedidos, respuestaVentas] = await Promise.all([
        fetch(`${API}/pedidos`),
        fetch(`${API}/ventas`)
      ]);

      if (!respuestaPedidos.ok || !respuestaVentas.ok) {
        throw new Error('No se pudieron cargar los datos.');
      }

      const datosPedidos = await respuestaPedidos.json();
      const datosVentas = await respuestaVentas.json();

      setPedidos(datosPedidos.filter(p => p.estado === 'Confirmado'));
      setVentas(datosVentas);
    } catch (error) {
      setMensaje(error.message);
    }
  }

  async function registrarVenta(e) {
    e.preventDefault();
    setMensaje('');

    if (!idPedido) {
      setMensaje('Seleccione un pedido confirmado.');
      return;
    }

    try {
      setCargando(true);

      const respuesta = await fetch(`${API}/ventas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idPedido: Number(idPedido),
          metodoPago
        })
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.detail || resultado.title || resultado
        );
      }

      setMensaje(
        resultado.mensaje || 'Venta registrada correctamente.'
      );

      setIdPedido('');
      await cargarDatos();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2>Registro de ventas</h2>
      <p>Registre las ventas de tarimas y madera a partir de pedidos confirmados.</p>

      {mensaje && (
        <p style={{
          padding: '10px',
          background: '#f0f0f0',
          borderRadius: '6px'
        }}>
          {mensaje}
        </p>
      )}

      <form onSubmit={registrarVenta}>
        <div style={{ marginBottom: '15px' }}>
          <label>Pedido confirmado</label>
          <br />
          <select
            value={idPedido}
            onChange={e => setIdPedido(e.target.value)}
            required
            style={{ padding: '10px', width: '100%', maxWidth: '400px' }}
          >
            <option value="">Seleccione un pedido</option>
            {pedidos.map(p => (
              <option key={p.idPedido} value={p.idPedido}>
                Pedido #{p.idPedido}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>Método de pago</label>
          <br />
          <select
            value={metodoPago}
            onChange={e => setMetodoPago(e.target.value)}
            style={{ padding: '10px', width: '100%', maxWidth: '400px' }}
          >
            <option value="Efectivo">Efectivo</option>
            <option value="Transferencia">Transferencia</option>
            <option value="Tarjeta">Tarjeta</option>
          </select>
        </div>

        <button type="submit" disabled={cargando}>
          {cargando ? 'Registrando...' : 'Registrar venta'}
        </button>
      </form>

      <hr style={{ margin: '30px 0' }} />

      <h3>Historial de ventas</h3>

      {ventas.length === 0 ? (
        <p>No hay ventas registradas.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>ID venta</th>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Método de pago</th>
                <th>Estado de pago</th>
              </tr>
            </thead>
            <tbody>
              {ventas.map(v => (
                <tr key={v.idVenta}>
                  <td>{v.idVenta}</td>
                  <td>{v.idPedido}</td>
                  <td>{new Date(v.fechaVenta).toLocaleDateString('es-CR')}</td>
                  <td>₡{Number(v.total).toLocaleString('es-CR')}</td>
                  <td>{v.metodoPago || 'No indicado'}</td>
                  <td>{v.estadoPago}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
