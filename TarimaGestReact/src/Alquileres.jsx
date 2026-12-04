import { useEffect, useState } from 'react'

const API_URL = 'https://tarimages.somee.com/api'

const fechaHoy = () => {
  const fecha = new Date()
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

const detalleInicial = {
  idProducto: '',
  cantidad: '1',
  fechaInicio: fechaHoy(),
  fechaFinPrevista: fechaHoy()
}

function Alquileres() {
  const [alquileres, setAlquileres] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])

  const [idCliente, setIdCliente] = useState('')
  const [fechaDevolucion, setFechaDevolucion] = useState(fechaHoy())
  const [observaciones, setObservaciones] = useState('')

  const [detalles, setDetalles] = useState([detalleInicial])
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    cargarDatos()
  }, [])

  async function cargarDatos() {
    try {
      const [resAlquileres, resClientes, resProductos] =
        await Promise.all([
          fetch(`${API_URL}/alquileres`),
          fetch(`${API_URL}/clientes`),
          fetch(`${API_URL}/productos`)
        ])

      if (!resAlquileres.ok || !resClientes.ok || !resProductos.ok) {
        throw new Error('No se pudieron cargar los datos.')
      }

      const datosAlquileres = await resAlquileres.json()
      const datosClientes = await resClientes.json()
      const datosProductos = await resProductos.json()

      setAlquileres(datosAlquileres)
      setClientes(datosClientes)
      setProductos(datosProductos)

    } catch (error) {
      setMensaje(error.message || 'Error de conexión con la API.')
    }
  }

  function cambiarDetalle(index, campo, valor) {
    setDetalles(actuales =>
      actuales.map((detalle, i) =>
        i === index
          ? { ...detalle, [campo]: valor }
          : detalle
      )
    )
  }

  function agregarDetalle() {
    setDetalles(actuales => [
      ...actuales,
      { ...detalleInicial }
    ])
  }

  function quitarDetalle(index) {
    if (detalles.length === 1) {
      setMensaje('El alquiler debe tener al menos un producto.')
      return
    }

    setDetalles(actuales =>
      actuales.filter((_, i) => i !== index)
    )
  }

  function limpiarFormulario() {
    setIdCliente('')
    setFechaDevolucion(fechaHoy())
    setObservaciones('')
    setDetalles([{ ...detalleInicial }])
  }

  function nombreCliente(id) {
    const cliente = clientes.find(
      c => c.idCliente === Number(id)
    )

    return cliente?.nombre || `Cliente ${id}`
  }

  function nombreProducto(id) {
    const producto = productos.find(
      p => p.id === Number(id)
    )

    return producto?.nombre || `Producto ${id}`
  }

  function disponibilidad(id) {
    const producto = productos.find(
      p => p.id === Number(id)
    )

    return producto?.cantidadDisponible ?? 0
  }

  function formatoFecha(fecha) {
    if (!fecha) return '—'

    return new Date(fecha).toLocaleDateString('es-CR', {
      timeZone: 'UTC'
    })
  }

  function moneda(valor) {
    return `₡${Number(valor || 0).toLocaleString('es-CR')}`
  }

  async function registrarAlquiler(e) {
    e.preventDefault()
    setMensaje('')

    if (!idCliente) {
      setMensaje('Selecciona un cliente.')
      return
    }

    if (!fechaDevolucion || fechaDevolucion < fechaHoy()) {
      setMensaje('Selecciona una fecha de devolución válida.')
      return
    }

    for (const detalle of detalles) {
      if (!detalle.idProducto || Number(detalle.cantidad) <= 0) {
        setMensaje('Selecciona productos y cantidades válidas.')
        return
      }

      if (
        detalle.fechaInicio < fechaHoy() ||
        detalle.fechaFinPrevista < detalle.fechaInicio ||
        detalle.fechaFinPrevista > fechaDevolucion
      ) {
        setMensaje('Revisa las fechas de los productos.')
        return
      }

      if (Number(detalle.cantidad) > disponibilidad(detalle.idProducto)) {
        setMensaje(
          `No hay suficientes unidades de ${nombreProducto(detalle.idProducto)}.`
        )
        return
      }
    }

    const datos = {
      idCliente: Number(idCliente),
      fechaDevolucionPrevista: fechaDevolucion,
      observaciones: observaciones.trim() || null,
      detalles: detalles.map(detalle => ({
        idProducto: Number(detalle.idProducto),
        cantidad: Number(detalle.cantidad),
        fechaInicio: detalle.fechaInicio,
        fechaFinPrevista: detalle.fechaFinPrevista
      }))
    }

    setCargando(true)

    try {
      const respuesta = await fetch(`${API_URL}/alquileres`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(datos)
      })

      if (!respuesta.ok) {
        const texto = await respuesta.text()
        throw new Error(texto || 'No se pudo registrar el alquiler.')
      }

      const resultado = await respuesta.json()

      setMensaje(
        `¡Alquiler #${resultado.idAlquiler ?? resultado.IdAlquiler} registrado! Total estimado: ${moneda(resultado.totalEstimado ?? resultado.TotalEstimado)}`
      )

      limpiarFormulario()
      await cargarDatos()

    } catch (error) {
      setMensaje(error.message || 'Error al registrar el alquiler.')
    } finally {
      setCargando(false)
    }
  }
    return (
    <section className="admin-content">

     <div className="alquileres-header">
  <div>
    <span className="section-eyebrow">GESTIÓN DE INVENTARIO</span>
    <h2>Alquileres de tarimas y madera</h2>
    <p>Registra alquileres y controla las fechas de devolución.</p>
  </div>

  <button
    type="button"
    className="alquileres-actualizar"
    onClick={cargarDatos}
    disabled={cargando}
  >
    ↻ Actualizar
  </button>
</div>

      {mensaje && (
        <div className="message">
          {mensaje}
        </div>
      )}

      <div className="content-grid">

        <section className="form-card">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">NUEVO REGISTRO</span>
              <h2>Registrar alquiler</h2>
            </div>
          </div>

          <form onSubmit={registrarAlquiler}>

            <div className="form-group">
              <label>Cliente</label>
              <select
                value={idCliente}
                onChange={e => setIdCliente(e.target.value)}
                required
              >
                <option value="">Selecciona un cliente</option>

                {clientes.map(cliente => (
                  <option
                    key={cliente.idCliente}
                    value={cliente.idCliente}
                  >
                    {cliente.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Fecha general de devolución</label>
              <input
                type="date"
                value={fechaDevolucion}
                min={fechaHoy()}
                onChange={e => setFechaDevolucion(e.target.value)}
                required
              />
            </div>

            <div className="section-heading">
              <h3>Productos del alquiler</h3>
            </div>

            {detalles.map((detalle, index) => (
              <div className="pedido-linea" key={index}>

                <div className="form-group">
                  <label>Producto</label>
                  <select
                    value={detalle.idProducto}
                    onChange={e =>
                      cambiarDetalle(index, 'idProducto', e.target.value)
                    }
                    required
                  >
                    <option value="">Selecciona un producto</option>

                    {productos.map(producto => (
                      <option
                        key={producto.id}
                        value={producto.id}
                        disabled={
                          disponibilidad(producto.id) <= 0 &&
                          detalle.idProducto !== String(producto.id)
                        }
                      >
                        {producto.nombre} — Disponibles: {disponibilidad(producto.id)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Cantidad</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={detalle.cantidad}
                    onChange={e =>
                      cambiarDetalle(index, 'cantidad', e.target.value)
                    }
                    required
                  />
                </div>

                <div className="form-row">

                  <div className="form-group">
                    <label>Fecha de inicio</label>
                    <input
                      type="date"
                      min={fechaHoy()}
                      max={fechaDevolucion}
                      value={detalle.fechaInicio}
                      onChange={e =>
                        cambiarDetalle(index, 'fechaInicio', e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Fin previsto</label>
                    <input
                      type="date"
                      min={detalle.fechaInicio}
                      max={fechaDevolucion}
                      value={detalle.fechaFinPrevista}
                      onChange={e =>
                        cambiarDetalle(index, 'fechaFinPrevista', e.target.value)
                      }
                      required
                    />
                  </div>

                </div>

                <button
                  type="button"
                  className="btn-delete"
                  onClick={() => quitarDetalle(index)}
                >
                  Quitar producto
                </button>

              </div>
            ))}

            <button
              type="button"
              className="btn-secondary"
              onClick={agregarDetalle}
            >
              + Agregar otro producto
            </button>

            <div className="form-group">
              <label>Observaciones</label>
              <textarea
                rows="3"
                value={observaciones}
                onChange={e => setObservaciones(e.target.value)}
                placeholder="Información adicional del alquiler..."
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={cargando}
            >
              {cargando ? 'Registrando...' : 'Registrar alquiler'}
            </button>

          </form>
        </section>

        <section className="table-card">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">REGISTROS</span>
              <h2>Alquileres registrados</h2>
            </div>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Alquiler</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Devolución prevista</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {alquileres.length === 0 ? (
                  <tr>
                    <td colSpan="5">
                      No hay alquileres registrados.
                    </td>
                  </tr>
                ) : (
                  alquileres.map(alquiler => (
                    <tr key={alquiler.idAlquiler ?? alquiler.IdAlquiler}>
                      <td>
                        #{alquiler.idAlquiler ?? alquiler.IdAlquiler}
                      </td>

                      <td>
                        {nombreCliente(
                          alquiler.idCliente ?? alquiler.IdCliente
                        )}
                      </td>

                      <td>
                        {formatoFecha(
                          alquiler.fechaAlquiler ?? alquiler.FechaAlquiler
                        )}
                      </td>

                      <td>
                        {formatoFecha(
                          alquiler.fechaDevolucionPrevista ??
                          alquiler.FechaDevolucionPrevista
                        )}
                      </td>

                      <td>
                        {alquiler.estado ?? alquiler.Estado}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </section>
  )
}

export default Alquileres