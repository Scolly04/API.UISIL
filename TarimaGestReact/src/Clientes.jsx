
import { useEffect, useState } from 'react'

const API_URL = 'https://tarimages.somee.com/api/clientes'

function Clientes({ onVolver }) {
  const [clientes, setClientes] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState(false)

  const formularioInicial = {
    nombre: '',
    identificacion: '',
    telefono: '',
    correo: '',
    direccion: ''
  }

  const [formulario, setFormulario] = useState(formularioInicial)

  async function cargarClientes() {
    setCargando(true)

    try {
      const respuesta = await fetch(`${API_URL}/`)

      if (!respuesta.ok) {
        throw new Error('No se pudieron cargar los clientes.')
      }

      const datos = await respuesta.json()
      setClientes(datos)
    } catch (err) {
      setMensaje(err.message)
      setError(true)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarClientes()
  }, [])

  function cambiarCampo(e) {
    const { name, value } = e.target

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }))
  }

  function limpiarFormulario() {
    setFormulario(formularioInicial)
    setEditando(null)
  }

  async function guardarCliente(e) {
    e.preventDefault()
    setMensaje('')
    setError(false)

    if (!formulario.nombre.trim() || !formulario.correo.trim()) {
      setMensaje('El nombre y el correo son obligatorios.')
      setError(true)
      return
    }

    const datos = {
      nombre: formulario.nombre.trim(),
      identificacion: formulario.identificacion.trim() || null,
      telefono: formulario.telefono.trim() || null,
      correo: formulario.correo.trim(),
      direccion: formulario.direccion.trim() || null
    }

    try {
      const respuesta = await fetch(
        editando
          ? `${API_URL}/${editando}`
          : `${API_URL}/`,
        {
          method: editando ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(datos)
        }
      )

      if (!respuesta.ok) {
        const detalle = await respuesta.text()
        throw new Error(detalle || 'No se pudo guardar el cliente.')
      }

      setMensaje(
        editando
          ? 'Cliente actualizado correctamente.'
          : 'Cliente registrado correctamente.'
      )

      limpiarFormulario()
      await cargarClientes()
    } catch (err) {
      setMensaje(err.message)
      setError(true)
    }
  }

  function prepararEdicion(cliente) {
    setEditando(cliente.idCliente)

    setFormulario({
      nombre: cliente.nombre || '',
      identificacion: cliente.identificacion || '',
      telefono: cliente.telefono || '',
      correo: cliente.correo || '',
      direccion: cliente.direccion || ''
    })

    setMensaje('')
    setError(false)
  }

  async function eliminarCliente(id) {
    const confirmar = window.confirm(
      '¿Deseas eliminar este cliente?'
    )

    if (!confirmar) return

    setMensaje('')
    setError(false)

    try {
      const respuesta = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      })

      if (!respuesta.ok) {
        const detalle = await respuesta.text()
        throw new Error(
          detalle || 'No se pudo eliminar el cliente.'
        )
      }

      setMensaje('Cliente eliminado correctamente.')
      await cargarClientes()
    } catch (err) {
      setMensaje(err.message)
      setError(true)
    }
  }

  const clientesFiltrados = clientes.filter((cliente) => {
    const texto = busqueda.toLowerCase()

    return (
      cliente.nombre?.toLowerCase().includes(texto) ||
      cliente.identificacion?.toLowerCase().includes(texto) ||
      cliente.correo?.toLowerCase().includes(texto)
    )
  })

  return (
    <main className="clientes-page">
      <header className="clientes-header">
  <div>
    <p>Administra los clientes de TarimaGest.</p>
  </div>
</header>

      {mensaje && (
        <div className={error ? 'clientes-error' : 'clientes-mensaje'}>
          {mensaje}
        </div>
      )}

      <div className="clientes-resumen">
        <span>Total de clientes registrados</span>
        <strong>{clientes.length}</strong>
      </div>

      <div className="clientes-contenido">
        <section className="clientes-formulario">
          <h2>{editando ? 'Editar cliente' : 'Registrar cliente'}</h2>

          <form onSubmit={guardarCliente}>
            <label>Nombre completo *</label>
            <input
              name="nombre"
              value={formulario.nombre}
              onChange={cambiarCampo}
              placeholder="Nombre del cliente"
              required
            />

            <label>Identificación</label>
            <input
              name="identificacion"
              value={formulario.identificacion}
              onChange={cambiarCampo}
              placeholder="Número de identificación"
            />

            <label>Teléfono</label>
            <input
              name="telefono"
              value={formulario.telefono}
              onChange={cambiarCampo}
              placeholder="Número de teléfono"
            />

            <label>Correo electrónico *</label>
            <input
              type="email"
              name="correo"
              value={formulario.correo}
              onChange={cambiarCampo}
              placeholder="correo@ejemplo.com"
              required
            />

            <label>Dirección</label>
            <textarea
              name="direccion"
              value={formulario.direccion}
              onChange={cambiarCampo}
              placeholder="Dirección del cliente"
              rows="3"
            />

            <button type="submit">
              {editando ? 'Guardar cambios' : 'Registrar cliente'}
            </button>

            {editando && (
              <button
                type="button"
                className="clientes-cancelar"
                onClick={limpiarFormulario}
              >
                Cancelar edición
              </button>
            )}
          </form>

          <small>* Campos obligatorios</small>
        </section>

        <section className="clientes-tabla">
          <div className="clientes-tabla-titulo">
            <h2>Clientes registrados</h2>
          </div>

          <input
            className="clientes-busqueda"
            type="search"
            placeholder="Buscar por nombre, identificación o correo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />

          {cargando ? (
            <p>Cargando clientes...</p>
          ) : (
            <div className="clientes-scroll">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Identificación</th>
                    <th>Teléfono</th>
                    <th>Correo</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {clientesFiltrados.map((cliente) => (
                    <tr key={cliente.idCliente}>
                      <td>{cliente.idCliente}</td>
                      <td>{cliente.nombre}</td>
                      <td>{cliente.identificacion || '-'}</td>
                      <td>{cliente.telefono || '-'}</td>
                      <td>{cliente.correo}</td>
                      <td>
                        <div className="clientes-acciones">
                          <button
                            type="button"
                            onClick={() => prepararEdicion(cliente)}
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={() => eliminarCliente(cliente.idCliente)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {clientesFiltrados.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        No se encontraron clientes.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default Clientes
