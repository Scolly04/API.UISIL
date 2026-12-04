
import { useEffect, useState } from 'react';

const API = 'https://tarimages.somee.com/api';

export default function Devoluciones() {
  const [alquileres, setAlquileres] = useState([]);
  const [idAlquiler, setIdAlquiler] = useState('');
  const [detalles, setDetalles] = useState([]);
  const [fechaDevolucion, setFechaDevolucion] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [observaciones, setObservaciones] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    cargarAlquileres();
  }, []);

  async function cargarAlquileres() {
    try {
      const respuesta = await fetch(`${API}/alquileres`);
      if (!respuesta.ok) throw new Error('No se pudieron cargar los alquileres');

      const datos = await respuesta.json();
      setAlquileres(datos.filter(a =>
        a.estado === 'Activo' || a.estado === 'Vencido'
      ));
    } catch (error) {
      setMensaje(error.message);
    }
  }

  async function seleccionarAlquiler(id) {
    setIdAlquiler(id);
    setDetalles([]);
    setMensaje('');

    if (!id) return;

    try {
      const respuesta = await fetch(
        `${API}/alquileres/${id}/detalles-pendientes`
      );

      if (!respuesta.ok) throw new Error('No se pudieron consultar los productos');

      const datos = await respuesta.json();

      setDetalles(datos.filter(d => d.cantidadPendiente > 0).map(d => ({
        ...d,
        cantidadDevuelta: d.cantidadPendiente,
        estadoTarima: 'Buen estado',
        observaciones: ''
      })));
    } catch (error) {
      setMensaje(error.message);
    }
  }

  function actualizarDetalle(indice, campo, valor) {
    setDetalles(actuales =>
      actuales.map((detalle, i) =>
        i === indice ? { ...detalle, [campo]: valor } : detalle
      )
    );
  }

  async function registrarDevolucion(e) {
    e.preventDefault();
    setMensaje('');

    if (!idAlquiler) {
      setMensaje('Seleccione un alquiler.');
      return;
    }

    const detallesEnviar = detalles
      .filter(d => Number(d.cantidadDevuelta) > 0)
      .map(d => ({
        idDetalleAlquiler: d.idDetalleAlquiler,
        cantidadDevuelta: Number(d.cantidadDevuelta),
        estadoTarima: d.estadoTarima,
        observaciones: d.observaciones || null
      }));

    if (detallesEnviar.length === 0) {
      setMensaje('No hay cantidades para devolver.');
      return;
    }

    if (detallesEnviar.some(d =>
      d.cantidadDevuelta <= 0 ||
      d.cantidadDevuelta > (
        detalles.find(x => x.idDetalleAlquiler === d.idDetalleAlquiler)
          ?.cantidadPendiente ?? 0
      )
    )) {
      setMensaje('Revise las cantidades que desea devolver.');
      return;
    }

    const datos = {
      idAlquiler: Number(idAlquiler),
      fechaDevolucion,
      observaciones: observaciones || null,
      detalles: detallesEnviar
    };

    try {
      setCargando(true);

      const respuesta = await fetch(`${API}/devoluciones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.detail || resultado.title || resultado || 'Error al registrar la devolución');
      }

      setMensaje(resultado.mensaje || 'Devolución registrada correctamente.');
      setIdAlquiler('');
      setDetalles([]);
      setObservaciones('');
      await cargarAlquileres();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2>Registro de devoluciones</h2>
      <p>Registre las tarimas que los clientes devuelven de sus alquileres.</p>

      {mensaje && (
        <p style={{
          padding: '10px',
          background: '#f0f0f0',
          borderRadius: '6px'
        }}>
          {mensaje}
        </p>
      )}

      <form onSubmit={registrarDevolucion}>
        <div style={{ marginBottom: '15px' }}>
          <label>Seleccionar alquiler</label>
          <br />
          <select
            value={idAlquiler}
            onChange={e => seleccionarAlquiler(e.target.value)}
            style={{ padding: '10px', width: '100%', maxWidth: '400px' }}
          >
            <option value="">Seleccione un alquiler</option>
            {alquileres.map(a => (
              <option key={a.idAlquiler} value={a.idAlquiler}>
                Alquiler #{a.idAlquiler} - Cliente #{a.idCliente} - {a.estado}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>Fecha de devolución</label>
          <br />
          <input
            type="date"
            value={fechaDevolucion}
            onChange={e => setFechaDevolucion(e.target.value)}
            required
          />
        </div>

        {detalles.length > 0 && (
          <>
            <h3>Productos pendientes de devolución</h3>

            {detalles.map((d, indice) => (
              <div
                key={d.idDetalleAlquiler}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '15px',
                  marginBottom: '12px'
                }}
              >
                <h4>{d.nombreProducto}</h4>
                <p>Unidades pendientes: {d.cantidadPendiente}</p>

                <label>Cantidad que devuelve</label>
                <br />
                <input
                  type="number"
                  min="0"
                  max={d.cantidadPendiente}
                  value={d.cantidadDevuelta}
                  onChange={e => actualizarDetalle(
                    indice, 'cantidadDevuelta', e.target.value
                  )}
                />

                <br /><br />

                <label>Estado de las tarimas</label>
                <br />
                <select
                  value={d.estadoTarima}
                  onChange={e => actualizarDetalle(
                    indice, 'estadoTarima', e.target.value
                  )}
                >
                  <option value="Buen estado">Buen estado</option>
                  <option value="Dañada">Dañada</option>
                </select>

                <br /><br />

                <label>Observaciones del producto</label>
                <br />
                <input
                  type="text"
                  value={d.observaciones}
                  onChange={e => actualizarDetalle(
                    indice, 'observaciones', e.target.value
                  )}
                  placeholder="Observaciones opcionales"
                  style={{ width: '100%', maxWidth: '400px' }}
                />
              </div>
            ))}
          </>
        )}

        <div style={{ marginBottom: '15px' }}>
          <label>Observaciones generales</label>
          <br />
          <textarea
            value={observaciones}
            onChange={e => setObservaciones(e.target.value)}
            rows="3"
            style={{ width: '100%', maxWidth: '500px' }}
          />
        </div>

        <button type="submit" disabled={cargando}>
          {cargando ? 'Registrando...' : 'Registrar devolución'}
        </button>
      </form>
    </div>
  );
}
