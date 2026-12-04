
import { useState } from 'react';
import './App.css';

import Clientes from './Clientes';
import Pedidos from './Pedidos';
import Alquileres from './Alquileres';
import Devoluciones from './Devoluciones';
import Reparaciones from './Reparaciones';
import Ventas from './Ventas';
import MovimientosInventario from './MovimientosInventario';

const API_URL = '/api';

const formularioInicial = {
  nombre: '',
  precio: '',
  idCategoria: '',
  precioAlquilerDia: '',
  cantidadEnPropiedad: '0'
};

function App() {
  const [vista, setVista] = useState('productos');
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [logueado, setLogueado] = useState(false);

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');

  const [formulario, setFormulario] = useState(formularioInicial);
  const [editando, setEditando] = useState(null);

  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  // =====================================
  // FUNCIONES DEL FORMULARIO
  // =====================================

  function cambiarCampo(e) {
    const { name, value } = e.target;

    setFormulario(actual => ({
      ...actual,
      [name]: value
    }));
  }

  async function leerError(respuesta, mensajePredeterminado) {
    const texto = await respuesta.text();
    throw new Error(texto || mensajePredeterminado);
  }

  // =====================================
  // INICIO DE SESIÓN
  // =====================================

  async function iniciarSesion(e) {
    e.preventDefault();

    setMensaje('');
    setCargando(true);

    try {
      const respuesta = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          usuario,
          contrasena
        })
      });

      if (!respuesta.ok) {
        await leerError(
          respuesta,
          'Usuario o contraseña incorrectos.'
        );
      }

      setLogueado(true);
      setVista('productos');

      await Promise.all([
        cargarProductos(),
        cargarCategorias()
      ]);

      setMensaje('¡Bienvenido a TarimaGest!');
    } catch (error) {
      setMensaje(
        error.message || 'No se pudo conectar con la API.'
      );
    } finally {
      setCargando(false);
    }
  }

  // =====================================
  // CONSULTAR PRODUCTOS
  // =====================================

  async function cargarProductos() {
    try {
      const respuesta = await fetch(`${API_URL}/productos`);

      if (!respuesta.ok) {
        await leerError(
          respuesta,
          'Error al cargar productos.'
        );
      }

      setProductos(await respuesta.json());
    } catch (error) {
      setMensaje(
        error.message || 'No se pudieron cargar los productos.'
      );
    }
  }

  // =====================================
  // CONSULTAR CATEGORÍAS
  // =====================================

  async function cargarCategorias() {
    try {
      const respuesta = await fetch(`${API_URL}/categorias`);

      if (!respuesta.ok) {
        await leerError(
          respuesta,
          'Error al cargar categorías.'
        );
      }

      setCategorias(await respuesta.json());
    } catch (error) {
      setMensaje(
        error.message || 'No se pudieron cargar las categorías.'
      );
    }
  }

  // =====================================
  // REGISTRAR O ACTUALIZAR PRODUCTOS
  // =====================================

  async function guardarProducto(e) {
    e.preventDefault();
    setMensaje('');

    const precio = Number(formulario.precio);

    const precioAlquiler = formulario.precioAlquilerDia === ''
      ? null
      : Number(formulario.precioAlquilerDia);

    const cantidad = Number(formulario.cantidadEnPropiedad);

    if (!formulario.nombre.trim()) {
      setMensaje('Escribe el nombre del producto.');
      return;
    }

    if (
      formulario.precio === '' ||
      !Number.isFinite(precio) ||
      precio < 0
    ) {
      setMensaje('Ingresa un precio de venta válido.');
      return;
    }

    if (
      precioAlquiler !== null &&
      (!Number.isFinite(precioAlquiler) || precioAlquiler < 0)
    ) {
      setMensaje('Ingresa un precio de alquiler válido.');
      return;
    }

    if (!Number.isInteger(cantidad) || cantidad < 0) {
      setMensaje(
        'La cantidad debe ser un número entero mayor o igual a cero.'
      );
      return;
    }

    const producto = {
      nombre: formulario.nombre.trim(),
      precio,
      idCategoria: formulario.idCategoria === ''
        ? null
        : Number(formulario.idCategoria),
      precioAlquilerDia: precioAlquiler,
      cantidadEnPropiedad: cantidad
    };

    const url = editando
      ? `${API_URL}/productos/${editando}`
      : `${API_URL}/productos`;

    try {
      const respuesta = await fetch(url, {
        method: editando ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(producto)
      });

      if (!respuesta.ok) {
        const texto = await respuesta.text();

        throw new Error(
          texto || 'No se pudo guardar el producto.'
        );
      }

      setMensaje(
        editando
          ? 'Producto actualizado correctamente.'
          : 'Producto registrado correctamente.'
      );

      limpiarFormulario();
      await cargarProductos();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  // =====================================
  // PREPARAR EDICIÓN
  // =====================================

  function prepararEdicion(producto) {
    setEditando(producto.id);

    setFormulario({
      nombre: producto.nombre ?? '',
      precio: String(producto.precio ?? ''),
      idCategoria: producto.idCategoria == null
        ? ''
        : String(producto.idCategoria),
      precioAlquilerDia: producto.precioAlquilerDia == null
        ? ''
        : String(producto.precioAlquilerDia),
      cantidadEnPropiedad: String(
        producto.cantidadEnPropiedad ?? 0
      )
    });

    setMensaje('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  // =====================================
  // ELIMINAR PRODUCTO
  // =====================================

  async function eliminarProducto(id) {
    if (!window.confirm('¿Deseas eliminar este producto?')) {
      return;
    }

    try {
      const respuesta = await fetch(
        `${API_URL}/productos/${id}`,
        {
          method: 'DELETE'
        }
      );

      if (!respuesta.ok) {
        const texto = await respuesta.text();

        throw new Error(
          texto || 'No se pudo eliminar el producto.'
        );
      }

      setMensaje('Producto eliminado correctamente.');
      await cargarProductos();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  // =====================================
  // LIMPIAR FORMULARIO
  // =====================================

  function limpiarFormulario() {
    setFormulario(formularioInicial);
    setEditando(null);
  }

  // =====================================
  // CERRAR SESIÓN
  // =====================================

  function cerrarSesion() {
    setLogueado(false);
    setUsuario('');
    setContrasena('');
    setProductos([]);
    setCategorias([]);
    setVista('productos');

    limpiarFormulario();

    setMensaje('');
    setBusqueda('');
  }

  // =====================================
  // DATOS PARA MOSTRAR
  // =====================================

  const productosFiltrados = productos.filter(producto =>
    (producto.nombre || '')
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  const moneda = valor =>
    `₡${Number(valor || 0).toLocaleString('es-CR')}`;

  const nombreCategoria = id =>
    categorias.find(c => c.idCategoria === id)?.nombre ||
    'Sin categoría';

  const totalPropiedad = productos.reduce(
    (total, p) =>
      total + Number(p.cantidadEnPropiedad || 0),
    0
  );

  const totalDisponibles = productos.reduce(
    (total, p) =>
      total + Number(p.cantidadDisponible || 0),
    0
  );

  if (!logueado) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="login-brand">
            <span className="login-brand-icon">🪵</span>
            <p className="brand-name">TARIMAGEST</p>
            <span className="brand-subtitle">Gestión de tarimas y madera</span>
          </div>

          <div className="login-heading">
            <span className="section-kicker">SISTEMA ADMINISTRATIVO</span>
            <h1>Bienvenido</h1>
            <p>Ingresa tus credenciales para continuar.</p>
          </div>

          <form onSubmit={iniciarSesion} className="login-form">
            <div className="form-group">
              <label htmlFor="usuario">Usuario</label>
              <input
                id="usuario"
                type="text"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="Ingresa tu usuario"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="contrasena">Contraseña</label>
              <input
                id="contrasena"
                type="password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                placeholder="Ingresa tu contraseña"
                required
              />
            </div>

            {mensaje && (
              <div className="message error-message">{mensaje}</div>
            )}

            <button
              type="submit"
              className="btn-primary login-button"
              disabled={cargando}
            >
              {cargando ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="login-footer">
            TARIMAGEST · Control de inventario y operaciones
          </p>
        </section>
      </main>
    );
  }

  const titulosVistas = {
    productos: 'Inventario de productos',
    clientes: 'Gestión de clientes',
    pedidos: 'Gestión de pedidos',
    alquileres: 'Alquiler de tarimas',
    devoluciones: 'Devoluciones',
    reparaciones: 'Reparaciones',
    ventas: 'Ventas',
    movimientos: 'Movimientos de inventario'
  };

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">🪵</div>
          <div>
            <h2>TARIMAGEST</h2>
            <span>Gestión de madera</span>
          </div>
        </div>

        <div className="sidebar-divider"></div>

        <div className="sidebar-section-label">MENÚ PRINCIPAL</div>

        <nav className="sidebar-nav">
          <button
            className={vista === 'productos' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('productos')}
          >
            <span className="nav-icon">▦</span>
            <span>Inventario</span>
          </button>

          <button
            className={vista === 'clientes' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('clientes')}
          >
            <span className="nav-icon">♙</span>
            <span>Clientes</span>
          </button>

          <button
            className={vista === 'pedidos' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('pedidos')}
          >
            <span className="nav-icon">▤</span>
            <span>Pedidos</span>
          </button>

          <button
            className={vista === 'alquileres' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('alquileres')}
          >
            <span className="nav-icon">⌂</span>
            <span>Alquileres</span>
          </button>

          <button
            className={vista === 'devoluciones' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('devoluciones')}
          >
            <span className="nav-icon">↩</span>
            <span>Devoluciones</span>
          </button>

          <button
            className={vista === 'reparaciones' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('reparaciones')}
          >
            <span className="nav-icon">⚒</span>
            <span>Reparaciones</span>
          </button>

          <button
            className={vista === 'ventas' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('ventas')}
          >
            <span className="nav-icon">₡</span>
            <span>Ventas</span>
          </button>

          <button
            className={vista === 'movimientos' ? 'nav-item active' : 'nav-item'}
            onClick={() => setVista('movimientos')}
          >
            <span className="nav-icon">⇄</span>
            <span>Movimientos</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">A</div>
            <div className="user-info">
              <strong>Administrador</strong>
              <span>Usuario del sistema</span>
            </div>
          </div>

          <button className="logout-button" onClick={cerrarSesion}>
            <span>↪</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-heading">
            <span className="topbar-eyebrow">TARIMAGEST / PANEL DE CONTROL</span>
            <h1>{titulosVistas[vista]}</h1>
          </div>

          <div className="topbar-status">
            <span className="status-dot"></span>
            Sistema conectado
          </div>
        </header>

          {vista === 'clientes' && <Clientes />}
          {vista === 'pedidos' && <Pedidos />}
          {vista === 'alquileres' && <Alquileres />}
          {vista === 'devoluciones' && <Devoluciones />}
          {vista === 'reparaciones' && <Reparaciones />}
          {vista === 'ventas' && <Ventas />}
          {vista === 'movimientos' && <MovimientosInventario />}

          {vista === 'productos' && (
            <div className="dashboard-content">
              <section className="dashboard-welcome">
                <div>
                  <span className="section-kicker">RESUMEN DEL NEGOCIO</span>
                  <h2>Control de inventario</h2>
                  <p>
                    Administra tus tarimas, productos de madera y
                    disponibilidad desde un solo lugar.
                  </p>
                </div>
                <div className="welcome-decoration">🪵</div>
              </section>

              <section className="dashboard-stats">
                <article className="stat-card">
                  <span className="stat-icon">▦</span>
                  <span className="stat-label">Tipos de productos</span>
                  <strong>{productos.length}</strong>
                  <span className="stat-description">
                    Productos registrados
                  </span>
                </article>

                <article className="stat-card">
                  <span className="stat-icon">▤</span>
                  <span className="stat-label">Unidades en propiedad</span>
                  <strong>{totalPropiedad}</strong>
                  <span className="stat-description">
                    Total de unidades registradas
                  </span>
                </article>

                <article className="stat-card">
                  <span className="stat-icon">✓</span>
                  <span className="stat-label">Unidades disponibles</span>
                  <strong>{totalDisponibles}</strong>
                  <span className="stat-description">
                    Disponibles para venta o alquiler
                  </span>
                </article>
              </section>

              {mensaje && (
                <div className="message dashboard-message">
                  {mensaje}
                </div>
              )}

              <div className="content-grid">
                <section className="form-card">
                  <div className="section-heading">
                    <div>
                      <span className="section-kicker">
                        {editando ? 'ACTUALIZAR REGISTRO' : 'NUEVO REGISTRO'}
                      </span>
                      <h2>
                        {editando ? 'Editar producto' : 'Agregar producto'}
                      </h2>
                    </div>
                    <span className="card-heading-icon">＋</span>
                  </div>

                  <form onSubmit={guardarProducto}>
                    <div className="form-group">
                      <label htmlFor="nombre">Nombre del producto</label>
                      <input
                        id="nombre"
                        type="text"
                        value={formulario.nombre}
                        onChange={cambiarCampo}
                        name="nombre"
                        placeholder="Ej. Tarima europea"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="idCategoria">Categoría</label>
                      <select
                        id="idCategoria"
                        name="idCategoria"
                        value={formulario.idCategoria}
                        onChange={cambiarCampo}
                        required
                      >
                        <option value="">Selecciona una categoría</option>
                        {categorias.map((categoria) => (
                          <option
                            key={categoria.idCategoria}
                            value={categoria.idCategoria}
                          >
                            {categoria.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="precio">Precio de venta (₡)</label>
                        <input
                          id="precio"
                          type="number"
                          name="precio"
                          min="0"
                          step="0.01"
                          value={formulario.precio}
                          onChange={cambiarCampo}
                          placeholder="0.00"
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="precioAlquilerDia">
                          Alquiler por día (₡)
                        </label>
                        <input
                          id="precioAlquilerDia"
                          type="number"
                          name="precioAlquilerDia"
                          min="0"
                          step="0.01"
                          value={formulario.precioAlquilerDia}
                          onChange={cambiarCampo}
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="cantidadEnPropiedad">
                        Cantidad en propiedad
                      </label>
                      <input
                        id="cantidadEnPropiedad"
                        type="number"
                        name="cantidadEnPropiedad"
                        min="0"
                        step="1"
                        value={formulario.cantidadEnPropiedad}
                        onChange={cambiarCampo}
                        required
                      />
                    </div>

                    <div className="form-actions">
                      <button type="submit" className="btn-primary">
                        {editando ? 'Guardar cambios' : 'Registrar producto'}
                      </button>

                      {editando && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={limpiarFormulario}
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </form>
                </section>

                <section className="table-card">
                  <div className="section-heading">
                    <div>
                      <span className="section-kicker">CATÁLOGO</span>
                      <h2>Productos registrados</h2>
                    </div>
                    <span className="table-count">{productos.length}</span>
                  </div>

                  <div className="search-wrapper">
                    <input
                      type="search"
                      className="search-input"
                      placeholder="Buscar producto..."
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                    />
                  </div>

                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Categoría</th>
                          <th>Venta</th>
                          <th>Alquiler/día</th>
                          <th>Propiedad</th>
                          <th>Alquiladas</th>
                          <th>Reservadas</th>
                          <th>Reparación</th>
                          <th>Disponibles</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>

                      <tbody>
                        {productosFiltrados.length > 0 ? (
                          productosFiltrados.map((producto) => (
                            <tr key={producto.id}>
                              <td className="product-name-cell">
                                {producto.nombre}
                              </td>
                              <td>{nombreCategoria(producto.idCategoria)}</td>
                              <td>{moneda(producto.precio)}</td>
                              <td>{moneda(producto.precioAlquilerDia)}</td>
                              <td>{producto.cantidadEnPropiedad ?? 0}</td>
                              <td>{producto.cantidadAlquilada ?? 0}</td>
                              <td>{producto.cantidadReservada ?? 0}</td>
                              <td>{producto.cantidadEnReparacion ?? 0}</td>
                              <td>
                                <strong>
                                  {producto.cantidadDisponible ?? 0}
                                </strong>
                              </td>
                              <td>
                                <div className="table-actions">
                                  <button
                                    type="button"
                                    className="btn-edit"
                                    onClick={() => prepararEdicion(producto)}
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-delete"
                                    onClick={() => eliminarProducto(producto.id)}
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="10" className="empty-table">
                              No se encontraron productos registrados.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </div>
          )}
        </section>
      </main>
    );
  }

export default App;
