
import { useEffect, useState } from 'react';

const API = 'https://tarimages.somee.com/api';

export default function Reparaciones() {
  const [productos, setProductos] = useState([]);
  const [idProducto, setIdProducto] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [referencia, setReferencia] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    cargarProductos();
  }, []);

  async function cargarProductos() {
    try {
      const respuesta = await fetch(`${API}/productos/`);
      if (!respuesta.ok) throw new Error('No se pudieron cargar los productos.');

      const datos = await respuesta.json();
      setProductos(datos.filter(p => p.cantidadEnReparacion > 0));
    } catch (error) {
      setMensaje(error.message);
    }
  }

  async function registrarReparacion(e) {
    e.preventDefault();
    setMensaje('');

    if (!idProducto || Number(cantidad) <= 0) {
      setMensaje('Seleccione un producto e indique una cantidad válida.');
      return;
    }

    const producto = productos.find(p => p.id === Number(idProducto));

    if (!producto || Number(cantidad) > producto.cantidadEnReparacion) {
      setMensaje('La cantidad supera las unidades que están en reparación.');
      return;
    }

    try {
      setCargando(true);

      const respuesta = await fetch(
        `${API}/movimientos-inventario/salida-reparacion`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idProducto: Number(idProducto),
            tipoMovimiento: 'SalidaReparacion',
            cantidad: Number(cantidad),
            fechaMovimiento: new Date().toISOString(),
            referencia: referencia || null,
            observaciones: observaciones || null
          })
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.detail || resultado.title || 'No se pudo registrar la reparación.');
      }

      setMensaje('¡Reparación finalizada! Las unidades salieron del inventario en reparación.');
      setIdProducto('');
      setCantidad(1);
      setReferencia('');
      setObservaciones('');

      await cargarProductos();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2>Gestión de reparaciones</h2>
      <p>Registre las tarimas que han terminado su proceso de reparación.</p>

      {mensaje && (
        <p style={{ padding: '10px', background: '#f0f0f0', borderRadius: '6px' }}>
          {mensaje}
        </p>
      )}

      <form onSubmit={registrarReparacion}>
        <div style={{ marginBottom: '15px' }}>
          <label>Producto en reparación</label>
          <br />
          <select
            value={idProducto}
            onChange={e => setIdProducto(e.target.value)}
            required
            style={{ padding: '10px', width: '100%', maxWidth: '400px' }}
          >
            <option value="">Seleccione un producto</option>
            {productos.map(p => (
              <option key={p.id} value={p.id}>
                {p.nombre} - {p.cantidadEnReparacion} unidades
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>Cantidad reparada</label>
          <br />
          <input
            type="number"
            min="1"
            max={productos.find(p => p.id === Number(idProducto))?.cantidadEnReparacion || 1}
            value={cantidad}
            onChange={e => setCantidad(e.target.value)}
            required
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>Referencia (opcional)</label>
          <br />
          <input
            type="text"
            value={referencia}
            onChange={e => setReferencia(e.target.value)}
            placeholder="Ej. Reparación #001"
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>Observaciones</label>
          <br />
          <textarea
            rows="3"
            value={observaciones}
            onChange={e => setObservaciones(e.target.value)}
            style={{ width: '100%', maxWidth: '400px' }}
          />
        </div>

        <button type="submit" disabled={cargando}>
          {cargando ? 'Registrando...' : 'Registrar reparación'}
        </button>
      </form>
    </div>
  );
}
