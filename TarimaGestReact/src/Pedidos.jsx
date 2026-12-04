import { useEffect, useMemo, useState } from 'react'

const API_URL = 'https://tarimages.somee.com/api'

const formatoColones = valor =>
  `₡${Number(valor || 0).toLocaleString('es-CR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}`

function Pedidos() {
  const [pedidos, setPedidos] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [idCliente, setIdCliente] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [detalles, setDetalles] = useState([{ idProducto: '', cantidad: '1' }])
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null)
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    cargarDatos()
  }, [])

  async function respuestaJson(respuesta, mensajeError) {
    if (!respuesta.ok) {
      const texto = await respuesta.text()
      throw new Error(texto || mensajeError)
    }
    if (respuesta.status === 204) return null
    return respuesta.json()
  }

  async function cargarDatos() {
    setCargando(true)
    setMensaje('')
    try {
      const [rPedidos, rClientes, rProductos] = await Promise.all([
        fetch(`${API_URL}/pedidos`),
        fetch(`${API_URL}/clientes`),
        fetch(`${API_URL}/productos`)
      ])

      const [datosPedidos, datosClientes, datosProductos] = await Promise.all([
        respuestaJson(rPedidos, 'No se pudieron cargar los pedidos.'),
        respuestaJson(rClientes, 'No se pudieron cargar los clientes.'),
        respuestaJson(rProductos, 'No se pudieron cargar los productos.')
      ])

       setPedidos(datosPedidos)
      setClientes(datosClientes)
      setProductos(datosProductos)
    } catch (error) {
      setMensaje(error.message || 'No se pudieron cargar los datos.')
    } finally {
      setCargando(false)
    }
  }

  function cambiarDetalle(indice, campo, valor) {
    setDetalles(actuales =>
      actuales.map((detalle, i) =>
        i === indice ? { ...detalle, [campo]: valor } : detalle
      )
    )
  }

  function agregarDetalle() {
    setDetalles(actuales => [...actuales, { idProducto: '', cantidad: '1' }])
  }

  function quitarDetalle(indice) {
    setDetalles(actuales => actuales.filter((_, i) => i !== indice))
  }

  const totalEstimado = useMemo(() => detalles.reduce((total, detalle) => {
    const producto = productos.find(p => p.id === Number(detalle.idProducto))
    return total + Number(producto?.precio || 0) * Number(detalle.cantidad || 0)
  }, 0), [detalles, productos])

  async function registrarPedido(e) {
    e.preventDefault()
    setMensaje('')

    if (!idCliente) {
      setMensaje('Selecciona un cliente.')
      return
    }
    if (detalles.length === 0 || detalles.some(d =>
      !d.idProducto || !Number.isInteger(Number(d.cantidad)) || Number(d.cantidad) <= 0
    )) {
      setMensaje('Selecciona un producto y una cantidad entera mayor que cero en cada línea.')
      return
    }

    const ids = detalles.map(d => Number(d.idProducto))
    if (new Set(ids).size !== ids.length) {
      setMensaje('No repitas el mismo producto. Aumenta su cantidad en una sola línea.')
      return
    }

    const datos = {
      idCliente: Number(idCliente),
      observaciones: observaciones.trim() || null,
      detalles: detalles.map(d => ({
        idProducto: Number(d.idProducto),
        cantidad: Number(d.cantidad)
      }))
    }

    setCargando(true)
    try {
      const respuesta = await fetch(`${API_URL}/pedidos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      })
      const resultado = await respuestaJson(respuesta, 'No se pudo registrar el pedido.')
      setMensaje(`Pedido #${resultado.idPedido ?? resultado.IdPedido} registrado correctamente. Quedó pendiente.`)
      setIdCliente('')
      setObservaciones('')
      setDetalles([{ idProducto: '', cantidad: '1' }])
      setPedidoSeleccionado(null)
      await cargarDatos()
    } catch (error) {
      setMensaje(error.message || 'Ocurrió un error al registrar el pedido.')
    } finally {
      setCargando(false)
    }
  }

  async function consultarPedido(id) {
    setMensaje('')
    try {
      const respuesta = await fetch(`${API_URL}/pedidos/${id}`)
      const datos = await respuestaJson(respuesta, 'No se pudo consultar el pedido.')
      setPedidoSeleccionado(datos)
    } catch (error) {
      setMensaje(error.message || 'No se pudo consultar el pedido.')
    }
  }

  async function cambiarEstado(id, accion) {
    const verbo = accion === 'confirmar' ? 'confirmar' : 'cancelar'
    const pregunta = accion === 'confirmar'
      ? '¿Confirmar este pedido? Se reservarán las unidades del inventario.'
      : '¿Cancelar este pedido? Se liberarán las unidades reservadas.'
    if (!window.confirm(pregunta)) return

     setCargando(true)
    setMensaje('')
    try {
      const respuesta = await fetch(`${API_URL}/pedidos/${id}/${accion}`, {
        method: 'PUT'
      })
      const resultado = await respuestaJson(respuesta, `No se pudo ${verbo} el pedido.`)
      setMensaje(resultado?.mensaje || `Pedido ${verbo} correctamente.`)
      await cargarDatos()
      if (pedidoSeleccionado?.idPedido === id || pedidoSeleccionado?.IdPedido === id) {
        await consultarPedido(id)
      }
    } catch (error) {
      setMensaje(error.message || `Ocurrió un error al ${verbo} el pedido.`)
    } finally {
      setCargando(false)
    }
  }

  function nombreCliente(id) {
    const cliente = clientes.find(c => c.idCliente === id)
    return cliente?.nombre || `Cliente #${id}`
  }

  function estadoPedido(estado) {
    return estado || 'Sin estado'
  }

  return (
    <section className="admin-content">

      {mensaje && <div className="message dashboard-message" role="status">{mensaje}</div>}

      <div className="management">
        <section className="form-card">
          <div className="section-heading">
            <span className="section-kicker">NUEVO REGISTRO</span>
            <h3>Registrar pedido</h3>
            <p>El pedido se crea como pendiente. No reserva inventario hasta confirmarlo.</p>
          </div>

      <form onSubmit={registrarPedido}>
            <label htmlFor="pedido-cliente">Cliente</label>
            <select
              id="pedido-cliente"
              value={idCliente}
              onChange={e => setIdCliente(e.target.value)}
              required
            >
              <option value="">Selecciona un cliente</option>
              {clientes.map(cliente => (
                <option key={cliente.idCliente} value={cliente.idCliente}>
                  {cliente.nombre}
                </option>
              ))}
            </select>

            <div className="section-heading">
              <h3>Productos del pedido</h3>
            </div>

            {detalles.map((detalle, indice) => (
              <div key={indice} className="pedido-linea">
                <label htmlFor={`pedido-producto-${indice}`}>Producto</label>
                <select
                  id={`pedido-producto-${indice}`}
                  value={detalle.idProducto}
                  onChange={e => cambiarDetalle(indice, 'idProducto', e.target.value)}
                  required
                >
                  <option value="">Selecciona un producto</option>
                  {productos.map(producto => (
                    <option key={producto.id} value={producto.id}>
                      {producto.nombre} — {formatoColones(producto.precio)}
                    </option>
                  ))}
                </select>

                <label htmlFor={`pedido-cantidad-${indice}`}>Cantidad</label>
                <input
                  id={`pedido-cantidad-${indice}`}
                  type="number"
                  min="1"
                  step="1"
                  value={detalle.cantidad}
                  onChange={e => cambiarDetalle(indice, 'cantidad', e.target.value)}
                  required
                />

                {detalles.length > 1 && (
                  <button type="button" className="cancel-button" onClick={() => quitarDetalle(indice)}>
                    Quitar producto
                  </button>
                )}
              </div>
            ))}

 <button type="button" className="refresh-button" onClick={agregarDetalle}>
              + Agregar otro producto
            </button>

            <label htmlFor="pedido-observaciones">Observaciones</label>
            <textarea
              id="pedido-observaciones"
              rows="3"
              placeholder="Observaciones del pedido (opcional)"
              value={observaciones}
              onChange={e => setObservaciones(e.target.value)}
            />

            <p><strong>Total estimado: {formatoColones(totalEstimado)}</strong></p>
            <button className="primary-button" type="submit" disabled={cargando || clientes.length === 0 || productos.length === 0}>
              {cargando ? 'Procesando...' : 'Registrar pedido'}
            </button>
          </form>
        </section>

        <section className="table-card">
          <div className="table-heading">
            <div className="section-heading">
              <span className="section-kicker">REGISTROS</span>
              <h3>Pedidos registrados</h3>
              <p>Consulta los detalles y administra el estado de cada pedido.</p>
            </div>
            <button type="button" className="refresh-button" onClick={cargarDatos} disabled={cargando}>
              ↻ <span>Actualizar</span>
            </button>
          </div>

             <div className="pedidos-tabla-scroll">
            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map(pedido => {
                  const id = pedido.idPedido
                  const estado = pedido.estado
                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td>{nombreCliente(pedido.idCliente)}</td>
                      <td>{pedido.fechaPedido ? new Date(pedido.fechaPedido).toLocaleDateString('es-CR') : '—'}</td>
                      <td>
  <span className={`pedido-estado ${estado?.toLowerCase()}`}>
    {estadoPedido(estado)}
  </span>
</td>
                      <td>
                        <div className="actions">
                          <button type="button" className="edit-button" onClick={() => consultarPedido(id)}>
                            Ver
                          </button>
                          {estado === 'Pendiente' && (
                            <button type="button" className="edit-button" onClick={() => cambiarEstado(id, 'confirmar')} disabled={cargando}>
                              Confirmar
                            </button>
                          )}
                          {estado === 'Confirmado' && (
                            <button type="button" className="delete-button" onClick={() => cambiarEstado(id, 'cancelar')} disabled={cargando}>
                              Cancelar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {!cargando && pedidos.length === 0 && (
                  <tr><td colSpan="5" className="empty">Todavía no hay pedidos registrados.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {pedidoSeleccionado && (
            <div className="form-card pedido-detalle">
              <div className="section-heading">
                <span className="section-kicker">DETALLE DEL PEDIDO</span>
                <h3>Pedido #{pedidoSeleccionado.idPedido}</h3>
                <p>Cliente: {nombreCliente(pedidoSeleccionado.idCliente)} · Estado: {pedidoSeleccionado.estado}</p>
                {pedidoSeleccionado.observaciones && <p>{pedidoSeleccionado.observaciones}</p>}
              </div>
              <div className="table-container">
                <table>
                  <thead>
                    <tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Subtotal</th></tr>
                  </thead>
                  <tbody>
                    {(pedidoSeleccionado.detalles || []).map(detalle => (
                      <tr key={detalle.idDetallePedido}>
                        <td>{detalle.nombreProducto}</td>
                        <td>{detalle.cantidad}</td>
                        <td>{formatoColones(detalle.precioUnitario)}</td>
                        <td>{formatoColones(detalle.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p><strong>Total: {formatoColones(pedidoSeleccionado.total)}</strong></p>
              <button type="button" className="cancel-button" onClick={() => setPedidoSeleccionado(null)}>
                Cerrar detalle
              </button>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

export default Pedidos
