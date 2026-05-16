
const DB = {
    get: (key) => JSON.parse(localStorage.getItem(key)) || [],
    set: (key, val) => localStorage.setItem(key, JSON.stringify(val))
};

function initDB() {
    let barberos = DB.get('barberos');
    let servicios = DB.get('servicios');

    // Forzamos la actualización a los futbolistas si aún tienen los datos de los Shelby (o están vacíos)
    if (barberos.length === 0 || !barberos[0].img || barberos[0].img.includes('http') || barberos[0].nombre.includes('Shelby')) {
        DB.set('barberos', [
            { id: 1, nombre: 'Lionel Messi', disponible: true, img: 'img/b1.jpg' },
            { id: 2, nombre: 'Cristiano Ronaldo', disponible: true, img: 'img/b2.jpg' },
            { id: 3, nombre: 'Neymar Jr', disponible: true, img: 'img/b3.jpg' }
        ]);
    }

    if (servicios.length === 0 || !servicios[0].img || servicios[0].img.includes('http')) {
        DB.set('servicios', [
            { id: 1, nombre: 'Corte Clásico', precio: 15000, img: 'img/s1.jpg' },
            { id: 2, nombre: 'Corte y Barba', precio: 22000, img: 'img/s2.jpg' },
            { id: 3, nombre: 'Ritual Toalla Caliente', precio: 18000, img: 'img/s3.jpg' }
        ]);
    }

    if (!localStorage.getItem('citas')) DB.set('citas', []);
}
initDB();

const bloquesHorarios = [
    { id: 9, texto: "09:00 AM - 10:00 AM" }, { id: 10, texto: "10:00 AM - 11:00 AM" },
    { id: 11, texto: "11:00 AM - 12:00 PM" }, { id: 12, texto: "12:00 PM - 01:00 PM" },
    { id: 13, texto: "01:00 PM - 02:00 PM" }, { id: 14, texto: "02:00 PM - 03:00 PM" },
    { id: 15, texto: "03:00 PM - 04:00 PM" }, { id: 16, texto: "04:00 PM - 05:00 PM" },
    { id: 17, texto: "05:00 PM - 06:00 PM" }
];

// --- CLIENTE VISUAL ---
function cargarVistaCliente() {
    const barberos = DB.get('barberos');
    const servicios = DB.get('servicios');

    const gridBarberos = document.getElementById('gridBarberos');
    if(gridBarberos) {
        gridBarberos.innerHTML = barberos.map(b => `
            <div class="barbero-card">
                <img src="${b.img}" class="barbero-img" alt="${b.nombre}">
                <div class="barbero-info">
                    <h3>${b.nombre}</h3>
                    <span class="badge ${b.disponible ? 'bg-green' : 'bg-red'}">${b.disponible ? 'Disponible para reservas' : 'Actualmente Ocupado'}</span>
                </div>
            </div>
        `).join('');
    }

    const gridServicios = document.getElementById('gridServicios');
    if(gridServicios) {
        gridServicios.innerHTML = servicios.map(s => `
            <div class="servicio-card">
                <img src="${s.img}" alt="${s.nombre}" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover;">
                <h4>${s.nombre}</h4>
                <div class="precio">$${s.precio.toLocaleString('es-CL')}</div>
            </div>
        `).join('');
    }

    const disponibles = barberos.filter(b => b.disponible);
    const selectBarbero = document.getElementById('barberoId');
    if(selectBarbero) {
        selectBarbero.innerHTML = '<option value="">Selecciona un Profesional</option>' + 
            disponibles.map(b => `<option value="${b.id}">${b.nombre}</option>`).join('');
    }

    const selectServicio = document.getElementById('servicioId');
    if(selectServicio) {
        selectServicio.innerHTML = '<option value="">Selecciona un Servicio</option>' + 
            servicios.map(s => `<option value="${s.id}">${s.nombre} - $${s.precio.toLocaleString('es-CL')}</option>`).join('');
    }

    const inputFecha = document.getElementById('fechaCita');
    if(inputFecha) {
        const hoy = new Date().toISOString().split('T')[0];
        inputFecha.setAttribute('min', hoy);
    }

    generarHorarios();
}

function generarHorarios() {
    const fecha = document.getElementById('fechaCita')?.value;
    const barberoId = parseInt(document.getElementById('barberoId')?.value);
    const contenedor = document.getElementById('contenedorHorarios');
    const inputOculto = document.getElementById('horaSeleccionada');

    if(!contenedor) return;
    contenedor.innerHTML = '';
    inputOculto.value = '';

    if (!fecha || isNaN(barberoId)) {
        contenedor.innerHTML = '<p style="color:var(--text-muted); grid-column:1/-1;">Por favor selecciona la fecha y el barbero para ver sus horas disponibles.</p>';
        document.getElementById('btnSubmit').disabled = true;
        return;
    }

    const citasDelDia = DB.get('citas').filter(c => c.barberoId === barberoId && c.fecha === fecha);
    const horasOcupadas = citasDelDia.map(c => c.horaId);
    let hayDisponibles = false;

    bloquesHorarios.forEach(bloque => {
        let btn = document.createElement('div');
        if (horasOcupadas.includes(bloque.id)) {
            btn.className = 'hora-btn disabled';
            btn.innerText = bloque.texto + " (Ocupada)";
        } else {
            btn.className = 'hora-btn';
            btn.innerText = bloque.texto;
            btn.onclick = () => seleccionarHora(bloque.id, btn);
            hayDisponibles = true;
        }
        contenedor.appendChild(btn);
    });

    document.getElementById('btnSubmit').disabled = !hayDisponibles;
    if(!hayDisponibles) {
        contenedor.innerHTML += '<p style="color:var(--error); grid-column:1/-1; margin-top:10px;">Este barbero no tiene más horas disponibles para este día.</p>';
    }
}

function seleccionarHora(horaId, elemento) {
    if(elemento.classList.contains('disabled')) return;
    document.getElementById('horaSeleccionada').value = horaId;
    document.querySelectorAll('.hora-btn').forEach(b => b.classList.remove('selected'));
    elemento.classList.add('selected');
}

function agendarCita(e) {
    e.preventDefault();
    const cliente = document.getElementById('nombreCliente').value.trim();
    const barberoId = parseInt(document.getElementById('barberoId').value);
    const servicioId = parseInt(document.getElementById('servicioId').value);
    const fecha = document.getElementById('fechaCita').value;
    const horaId = parseInt(document.getElementById('horaSeleccionada').value);

    if (!cliente || isNaN(barberoId) || isNaN(servicioId) || !fecha || isNaN(horaId)) {
        alert("Completa todos los datos y selecciona una hora en color dorado."); return;
    }

    const citasActualizadas = DB.get('citas');
    const yaOcupada = citasActualizadas.some(c => c.barberoId === barberoId && c.fecha === fecha && c.horaId === horaId);

    if(yaOcupada) {
        alert("⚠️ ATENCIÓN: Esta hora y fecha con este barbero acaba de ser tomada por otra persona. Por favor elige otra hora.");
        generarHorarios();
        return;
    }

    const b = DB.get('barberos').find(x => x.id === barberoId);
    const s = DB.get('servicios').find(x => x.id === servicioId);
    const bloque = bloquesHorarios.find(x => x.id === horaId);

    citasActualizadas.push({ 
        id: Date.now(), cliente, 
        barberoId: b.id, barbero: b.nombre, 
        servicioId: s.id, servicio: s.nombre, 
        precio: s.precio, fecha: fecha, horaId: horaId, textoHora: bloque.texto,
        estado: 'pendiente' 
    });
    DB.set('citas', citasActualizadas);

    const btn = document.getElementById('btnSubmit');
    const originalText = btn.innerText;
    btn.style.backgroundColor = 'var(--success)';
    btn.innerText = '¡RESERVA EXITOSA!';

    setTimeout(() => {
        btn.style.backgroundColor = '';
        btn.innerText = originalText;
        e.target.reset();
        generarHorarios();
    }, 3000);
}

// --- ADMIN PANEL ---
function verificarAdmin() { if (sessionStorage.getItem('isAdmin') !== 'true') window.location.href = 'login.html'; }
function iniciarSesion(e) {
    e.preventDefault();
    if (document.getElementById('password').value === 'admin123') {
        sessionStorage.setItem('isAdmin', 'true'); window.location.href = 'admin.html';
    } else { alert('Clave incorrecta. Pista: admin123'); }
}
function cerrarSesion() { sessionStorage.removeItem('isAdmin'); window.location.href = 'index.html'; }

function cargarPanelAdmin() {
    verificarAdmin();

    const citas = DB.get('citas').sort((a,b) => (a.fecha > b.fecha) ? 1 : ((a.horaId > b.horaId) ? 1 : -1));
    document.getElementById('listaCitas').innerHTML = citas.length > 0 
        ? citas.map(c => `
            <li style="${c.estado === 'realizada' ? 'opacity:0.6;' : ''}">
                <div>
                    <strong style="color:var(--gold); font-size:1.1em;">📅 ${c.fecha} | ${c.textoHora}</strong>
                    ${c.estado === 'realizada' ? '<span class="badge bg-green" style="margin-left:10px;">REALIZADA</span>' : '<span class="badge" style="background:#f39c12; margin-left:10px;">PENDIENTE</span>'}<br>
                    👤 Cliente: <strong>${c.cliente}</strong><br>
                    ✂️ ${c.servicio} con Barbero: ${c.barbero}
                </div>
                <div style="display:flex; flex-direction:column; gap:8px;">
                    ${c.estado !== 'realizada' ? `<button class="btn-small bg-green" onclick="marcarRealizada(${c.id})">✔ Realizada</button>` : ''}
                    <button class="btn-small bg-red" onclick="eliminarCita(${c.id})">❌ Cancelar</button>
                </div>
            </li>
        `).join('')
        : '<li><p style="color:var(--text-muted);">No hay reservas en el sistema.</p></li>';

    const barberos = DB.get('barberos');
    document.getElementById('listaBarberos').innerHTML = barberos.map(b => `
        <li>
            <div style="display:flex; align-items:center; gap:15px;">
                <img src="${b.img}" style="width:40px; height:40px; border-radius:50%; object-fit:cover; object-position:top;">
                <div>
                    <strong>${b.nombre}</strong><br>
                    <span class="badge ${b.disponible ? 'bg-green' : 'bg-red'}">${b.disponible ? 'Disponible' : 'Ausente / Ocupado'}</span>
                </div>
            </div>
            <button class="btn-small" onclick="toggleBarbero(${b.id})">Cambiar Estado</button>
        </li>
    `).join('');

    const servicios = DB.get('servicios');
    document.getElementById('listaServicios').innerHTML = servicios.map(s => `
        <li>
            <div style="display:flex; align-items:center; gap:15px;">
                <img src="${s.img}" style="width:40px; height:40px; border-radius:5px; object-fit:cover;">
                <div>
                    <strong>${s.nombre}</strong><br>
                    <span style="color:var(--gold)">$${s.precio.toLocaleString('es-CL')}</span>
                </div>
            </div>
            <button class="btn-small bg-red" onclick="eliminarServicio(${s.id})">Borrar</button>
        </li>
    `).join('');
}

function marcarRealizada(id) {
    const citas = DB.get('citas');
    const cita = citas.find(c => c.id === id);
    if(cita) {
        cita.estado = 'realizada';
        DB.set('citas', citas);
        cargarPanelAdmin();
    }
}

function eliminarCita(id) {
    if(confirm("¿Seguro que deseas cancelar esta cita? La hora volverá a estar disponible para agendar.")) {
        const citas = DB.get('citas').filter(c => c.id !== id);
        DB.set('citas', citas);
        cargarPanelAdmin();
    }
}

function toggleBarbero(id) {
    const barberos = DB.get('barberos');
    const b = barberos.find(x => x.id === id);
    if (b) { 
        b.disponible = !b.disponible; 
        DB.set('barberos', barberos); 
        cargarPanelAdmin(); 
    }
}

function agregarServicio(e) {
    e.preventDefault();
    const nombre = document.getElementById('nombreNuevoServicio').value;
    const precio = parseFloat(document.getElementById('precioNuevoServicio').value);
    const servicios = DB.get('servicios');

    servicios.push({ 
        id: Date.now(), 
        nombre: nombre, 
        precio: precio, 
        img: 'img/s1.jpg'
    }); 
    DB.set('servicios', servicios);
    document.getElementById('formNuevoServicio').reset();
    cargarPanelAdmin();
}

function eliminarServicio(id) {
    if(confirm("¿Seguro que deseas eliminar este servicio del catálogo?")) {
        const servicios = DB.get('servicios').filter(s => s.id !== id);
        DB.set('servicios', servicios);
        cargarPanelAdmin();
    }
}
