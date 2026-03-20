"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Servicio = {
    id: string;
    nombre: string;
    duracion: number;
};

type TurnoRow = {
    id: number;
    nombre: string;
    telefono: string;
    fecha_iso: string;
    fecha_texto: string;
    horario: string;
    servicio_id: string;
    servicio_nombre: string;
    duracion: number;
};

type BloqueoHorarioRow = {
    id: number;
    fecha_iso: string;
    fecha_texto: string;
    horario: string;
};

type BloqueoDiaRow = {
    id: number;
    fecha_iso: string;
    fecha_texto: string;
};

const STORAGE_ADMIN_AUTH_KEY = "barber_admin_auth";

const ADMIN_USER = "admin";
const ADMIN_PASS = "1234";

const servicios: Servicio[] = [
    { id: "corte", nombre: "Corte", duracion: 30 },
    { id: "barba", nombre: "Barba", duracion: 30 },
    { id: "corte-barba", nombre: "Corte + Barba", duracion: 60 },
];

const horarios = [
    "15:00",
    "15:30",
    "16:00",
    "16:30",
    "17:00",
    "17:30",
    "18:00",
    "18:30",
    "19:00",
    "19:30",
    "20:00",
];

const nombresDiasLargos = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
];

const nombresMeses = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
];

function fechaTextoDesdeISO(fechaISO: string) {
    const [anio, mes, dia] = fechaISO.split("-").map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    return `${nombresDiasLargos[fecha.getDay()]} ${fecha.getDate()} de ${nombresMeses[fecha.getMonth()]}`;
}

function sumarMinutosAHorario(horario: string, minutos: number) {
    const [hora, minuto] = horario.split(":").map(Number);
    const fecha = new Date(2000, 0, 1, hora, minuto + minutos, 0, 0);
    return `${String(fecha.getHours()).padStart(2, "0")}:${String(
        fecha.getMinutes()
    ).padStart(2, "0")}`;
}

function obtenerSlotsDeDuracion(horarioInicio: string, duracion: number) {
    const cantidad = duracion / 30;
    return Array.from({ length: cantidad }, (_, i) =>
        sumarMinutosAHorario(horarioInicio, i * 30)
    );
}

export default function AdminPage() {
    const [autenticado, setAutenticado] = useState(false);
    const [usuario, setUsuario] = useState("");
    const [password, setPassword] = useState("");
    const [mensajeLogin, setMensajeLogin] = useState("");

    const [turnos, setTurnos] = useState<TurnoRow[]>([]);
    const [bloqueos, setBloqueos] = useState<BloqueoHorarioRow[]>([]);
    const [bloqueosDia, setBloqueosDia] = useState<BloqueoDiaRow[]>([]);
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState("");

    const [nombreManual, setNombreManual] = useState("");
    const [telefonoManual, setTelefonoManual] = useState("");
    const [fechaManual, setFechaManual] = useState("");
    const [horarioManual, setHorarioManual] = useState("");
    const [servicioManualId, setServicioManualId] = useState(servicios[0].id);

    const [editandoId, setEditandoId] = useState<number | null>(null);
    const [editNombre, setEditNombre] = useState("");
    const [editTelefono, setEditTelefono] = useState("");
    const [editFechaISO, setEditFechaISO] = useState("");
    const [editHorario, setEditHorario] = useState("");
    const [editServicioId, setEditServicioId] = useState(servicios[0].id);

    const [fechaBloqueo, setFechaBloqueo] = useState("");
    const [horarioBloqueo, setHorarioBloqueo] = useState("");
    const [fechaBloqueoDia, setFechaBloqueoDia] = useState("");

    useEffect(() => {
        const auth = localStorage.getItem(STORAGE_ADMIN_AUTH_KEY);
        if (auth === "true") {
            setAutenticado(true);
        }
    }, []);

    useEffect(() => {
        if (autenticado) {
            void cargarDatos();
        }
    }, [autenticado]);

    async function cargarDatos() {
        setCargando(true);

        const [turnosRes, bloqueosRes, bloqueosDiaRes] = await Promise.all([
            supabase
                .from("turnos")
                .select("*")
                .order("fecha_iso", { ascending: true })
                .order("horario", { ascending: true }),
            supabase
                .from("bloqueos_horarios")
                .select("*")
                .order("fecha_iso", { ascending: true })
                .order("horario", { ascending: true }),
            supabase
                .from("bloqueos_dias")
                .select("*")
                .order("fecha_iso", { ascending: true }),
        ]);

        if (turnosRes.error) console.error(turnosRes.error);
        if (bloqueosRes.error) console.error(bloqueosRes.error);
        if (bloqueosDiaRes.error) console.error(bloqueosDiaRes.error);

        setTurnos((turnosRes.data as TurnoRow[]) || []);
        setBloqueos((bloqueosRes.data as BloqueoHorarioRow[]) || []);
        setBloqueosDia((bloqueosDiaRes.data as BloqueoDiaRow[]) || []);
        setCargando(false);
    }

    function hacerLogin(e: React.FormEvent) {
        e.preventDefault();
        setMensajeLogin("");

        if (usuario === ADMIN_USER && password === ADMIN_PASS) {
            localStorage.setItem(STORAGE_ADMIN_AUTH_KEY, "true");
            setAutenticado(true);
            setUsuario("");
            setPassword("");
            return;
        }

        setMensajeLogin("Usuario o contraseña incorrectos.");
    }

    function cerrarSesion() {
        localStorage.removeItem(STORAGE_ADMIN_AUTH_KEY);
        setAutenticado(false);
    }

    function existeBloqueoDia(fechaISO: string) {
        return bloqueosDia.some((b) => b.fecha_iso === fechaISO);
    }

    function existeBloqueoSuperpuesto(
        fechaISO: string,
        horario: string,
        duracion: number
    ) {
        const nuevosSlots = obtenerSlotsDeDuracion(horario, duracion);

        if (existeBloqueoDia(fechaISO)) return true;

        return bloqueos.some(
            (bloqueo) =>
                bloqueo.fecha_iso === fechaISO && nuevosSlots.includes(bloqueo.horario)
        );
    }

    function existeTurnoSuperpuesto(
        fechaISO: string,
        horario: string,
        duracion: number,
        ignorarId?: number
    ) {
        const nuevosSlots = obtenerSlotsDeDuracion(horario, duracion);

        return turnos.some((turno) => {
            if (turno.fecha_iso !== fechaISO) return false;
            if (ignorarId !== undefined && turno.id === ignorarId) return false;

            const slotsTurno = obtenerSlotsDeDuracion(turno.horario, turno.duracion);
            return nuevosSlots.some((slot) => slotsTurno.includes(slot));
        });
    }

    async function agregarTurnoManual(e: React.FormEvent) {
        e.preventDefault();
        setMensaje("");

        const servicio =
            servicios.find((s) => s.id === servicioManualId) || servicios[0];

        if (
            !nombreManual.trim() ||
            !telefonoManual.trim() ||
            !fechaManual ||
            !horarioManual
        ) {
            setMensaje("Completá todos los campos del turno manual.");
            return;
        }

        if (existeBloqueoSuperpuesto(fechaManual, horarioManual, servicio.duracion)) {
            setMensaje("Ese horario está bloqueado.");
            return;
        }

        if (existeTurnoSuperpuesto(fechaManual, horarioManual, servicio.duracion)) {
            setMensaje("Ese horario se superpone con otro turno.");
            return;
        }

        const { error } = await supabase.from("turnos").insert([
            {
                nombre: nombreManual.trim(),
                telefono: telefonoManual.trim(),
                fecha_iso: fechaManual,
                fecha_texto: fechaTextoDesdeISO(fechaManual),
                horario: horarioManual,
                servicio_id: servicio.id,
                servicio_nombre: servicio.nombre,
                duracion: servicio.duracion,
            },
        ]);

        if (error) {
            console.error(error);
            setMensaje("No se pudo agregar el turno manual.");
            return;
        }

        setNombreManual("");
        setTelefonoManual("");
        setFechaManual("");
        setHorarioManual("");
        setServicioManualId(servicios[0].id);
        setMensaje("Turno manual agregado correctamente.");
        await cargarDatos();
    }

    function empezarEdicion(turno: TurnoRow) {
        setEditandoId(turno.id);
        setEditNombre(turno.nombre || "");
        setEditTelefono(turno.telefono || "");
        setEditFechaISO(turno.fecha_iso || "");
        setEditHorario(turno.horario || "");
        setEditServicioId(turno.servicio_id || servicios[0].id);
        setMensaje("");
    }

    function cancelarEdicion() {
        setEditandoId(null);
        setEditNombre("");
        setEditTelefono("");
        setEditFechaISO("");
        setEditHorario("");
        setEditServicioId(servicios[0].id);
    }

    async function guardarEdicion(id: number) {
        const servicio = servicios.find((s) => s.id === editServicioId) || servicios[0];

        if (
            !editNombre.trim() ||
            !editTelefono.trim() ||
            !editFechaISO ||
            !editHorario
        ) {
            setMensaje("Completá todos los campos para editar.");
            return;
        }

        if (existeBloqueoSuperpuesto(editFechaISO, editHorario, servicio.duracion)) {
            setMensaje("Ese horario está bloqueado.");
            return;
        }

        if (existeTurnoSuperpuesto(editFechaISO, editHorario, servicio.duracion, id)) {
            setMensaje("Ese horario se superpone con otro turno.");
            return;
        }

        const { error } = await supabase
            .from("turnos")
            .update({
                nombre: editNombre.trim(),
                telefono: editTelefono.trim(),
                fecha_iso: editFechaISO,
                fecha_texto: fechaTextoDesdeISO(editFechaISO),
                horario: editHorario,
                servicio_id: servicio.id,
                servicio_nombre: servicio.nombre,
                duracion: servicio.duracion,
            })
            .eq("id", id);

        if (error) {
            console.error(error);
            setMensaje("No se pudo editar el turno.");
            return;
        }

        cancelarEdicion();
        setMensaje("Turno editado correctamente.");
        await cargarDatos();
    }

    async function marcarAtendido(id: number) {
        const { error } = await supabase.from("turnos").delete().eq("id", id);

        if (error) {
            console.error(error);
            setMensaje("No se pudo marcar como atendido.");
            return;
        }

        setMensaje("Turno marcado como atendido y eliminado.");
        await cargarDatos();
    }

    async function bloquearHorario(e: React.FormEvent) {
        e.preventDefault();
        setMensaje("");

        if (!fechaBloqueo || !horarioBloqueo) {
            setMensaje("Elegí fecha y horario para bloquear.");
            return;
        }

        if (existeBloqueoDia(fechaBloqueo)) {
            setMensaje("Ese día ya está bloqueado completo.");
            return;
        }

        const yaBloqueado = bloqueos.some(
            (b) => b.fecha_iso === fechaBloqueo && b.horario === horarioBloqueo
        );
        if (yaBloqueado) {
            setMensaje("Ese horario ya está bloqueado.");
            return;
        }

        const ocupado = turnos.some(
            (t) =>
                t.fecha_iso === fechaBloqueo &&
                obtenerSlotsDeDuracion(t.horario, t.duracion).includes(horarioBloqueo)
        );

        if (ocupado) {
            setMensaje("No podés bloquear un horario ocupado por un turno.");
            return;
        }

        const { error } = await supabase.from("bloqueos_horarios").insert([
            {
                fecha_iso: fechaBloqueo,
                fecha_texto: fechaTextoDesdeISO(fechaBloqueo),
                horario: horarioBloqueo,
            },
        ]);

        if (error) {
            console.error(error);
            setMensaje("No se pudo bloquear el horario.");
            return;
        }

        setFechaBloqueo("");
        setHorarioBloqueo("");
        setMensaje("Horario bloqueado correctamente.");
        await cargarDatos();
    }

    async function bloquearDiaCompleto(e: React.FormEvent) {
        e.preventDefault();
        setMensaje("");

        if (!fechaBloqueoDia) {
            setMensaje("Elegí una fecha para bloquear.");
            return;
        }

        if (existeBloqueoDia(fechaBloqueoDia)) {
            setMensaje("Ese día ya está bloqueado.");
            return;
        }

        if (turnos.some((t) => t.fecha_iso === fechaBloqueoDia)) {
            setMensaje("No podés bloquear un día que ya tiene turnos.");
            return;
        }

        const { error } = await supabase.from("bloqueos_dias").insert([
            {
                fecha_iso: fechaBloqueoDia,
                fecha_texto: fechaTextoDesdeISO(fechaBloqueoDia),
            },
        ]);

        if (error) {
            console.error(error);
            setMensaje("No se pudo bloquear el día.");
            return;
        }

        setFechaBloqueoDia("");
        setMensaje("Día completo bloqueado.");
        await cargarDatos();
    }

    async function desbloquearHorario(id: number) {
        const { error } = await supabase
            .from("bloqueos_horarios")
            .delete()
            .eq("id", id);

        if (error) {
            console.error(error);
            setMensaje("No se pudo desbloquear el horario.");
            return;
        }

        setMensaje("Horario desbloqueado.");
        await cargarDatos();
    }

    async function desbloquearDia(id: number) {
        const { error } = await supabase.from("bloqueos_dias").delete().eq("id", id);

        if (error) {
            console.error(error);
            setMensaje("No se pudo desbloquear el día.");
            return;
        }

        setMensaje("Día desbloqueado.");
        await cargarDatos();
    }

    const turnosOrdenados = useMemo(() => {
        return [...turnos].sort((a, b) => {
            const fechaComp = a.fecha_iso.localeCompare(b.fecha_iso);
            if (fechaComp !== 0) return fechaComp;
            return a.horario.localeCompare(b.horario);
        });
    }, [turnos]);

    const bloqueosOrdenados = useMemo(() => {
        return [...bloqueos].sort((a, b) => {
            const fechaComp = a.fecha_iso.localeCompare(b.fecha_iso);
            if (fechaComp !== 0) return fechaComp;
            return a.horario.localeCompare(b.horario);
        });
    }, [bloqueos]);

    const bloqueosDiaOrdenados = useMemo(() => {
        return [...bloqueosDia].sort((a, b) => a.fecha_iso.localeCompare(b.fecha_iso));
    }, [bloqueosDia]);

    if (!autenticado) {
        return (
            <main className="min-h-screen bg-neutral-950 text-white">
                <section className="mx-auto flex min-h-screen max-w-md items-center px-6 py-10">
                    <div className="w-full rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
                        <h1 className="text-3xl font-bold">Login admin</h1>
                        <p className="mt-2 text-neutral-400">
                            Demo: usuario <span className="font-semibold text-white">admin</span> y contraseña{" "}
                            <span className="font-semibold text-white">1234</span>
                        </p>

                        <form onSubmit={hacerLogin} className="mt-6 space-y-4">
                            <input
                                type="text"
                                placeholder="Usuario"
                                value={usuario || ""}
                                onChange={(e) => setUsuario(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            />
                            <input
                                type="password"
                                placeholder="Contraseña"
                                value={password || ""}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            />
                            <button className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90">
                                Ingresar
                            </button>
                        </form>

                        {mensajeLogin && (
                            <div className="mt-4 rounded-2xl border border-red-700 bg-red-950 px-4 py-3 text-sm text-red-300">
                                {mensajeLogin}
                            </div>
                        )}
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white">
            <section className="mx-auto max-w-7xl px-6 py-10">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <span className="rounded-full border border-neutral-700 px-4 py-1 text-sm text-neutral-300">
                            Panel administrador
                        </span>
                        <h1 className="mt-4 text-4xl font-bold">Gestión de turnos</h1>
                        <p className="mt-2 text-neutral-400">
                            Turnos manuales, edición, bloqueos y servicios.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={cerrarSesion}
                        className="rounded-2xl border border-neutral-700 px-4 py-2 text-sm transition hover:border-neutral-500"
                    >
                        Cerrar sesión
                    </button>
                </div>

                {mensaje && (
                    <div className="mb-6 rounded-2xl border border-emerald-700 bg-emerald-950 px-4 py-3 text-sm text-emerald-300">
                        {mensaje}
                    </div>
                )}

                <div className="grid gap-8 lg:grid-cols-3">
                    <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-xl font-semibold">Agregar turno manual</h2>
                        <form onSubmit={agregarTurnoManual} className="mt-5 space-y-4">
                            <input
                                type="text"
                                placeholder="Nombre"
                                value={nombreManual || ""}
                                onChange={(e) => setNombreManual(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            />
                            <input
                                type="tel"
                                placeholder="Teléfono"
                                value={telefonoManual || ""}
                                onChange={(e) => setTelefonoManual(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            />
                            <input
                                type="date"
                                value={fechaManual || ""}
                                onChange={(e) => setFechaManual(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            />
                            <select
                                value={horarioManual || ""}
                                onChange={(e) => setHorarioManual(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            >
                                <option value="">Seleccionar horario</option>
                                {horarios.map((hora) => (
                                    <option key={hora} value={hora}>
                                        {hora}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={servicioManualId || ""}
                                onChange={(e) => setServicioManualId(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            >
                                {servicios.map((servicio) => (
                                    <option key={servicio.id} value={servicio.id}>
                                        {servicio.nombre} ({servicio.duracion} min)
                                    </option>
                                ))}
                            </select>

                            <button className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90">
                                Agregar turno
                            </button>
                        </form>
                    </div>

                    <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-xl font-semibold">Bloquear horario</h2>
                        <form onSubmit={bloquearHorario} className="mt-5 space-y-4">
                            <input
                                type="date"
                                value={fechaBloqueo || ""}
                                onChange={(e) => setFechaBloqueo(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            />
                            <select
                                value={horarioBloqueo || ""}
                                onChange={(e) => setHorarioBloqueo(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            >
                                <option value="">Seleccionar horario</option>
                                {horarios.map((hora) => (
                                    <option key={hora} value={hora}>
                                        {hora}
                                    </option>
                                ))}
                            </select>

                            <button className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90">
                                Bloquear horario
                            </button>
                        </form>
                    </div>

                    <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-xl font-semibold">Bloquear día completo</h2>
                        <form onSubmit={bloquearDiaCompleto} className="mt-5 space-y-4">
                            <input
                                type="date"
                                value={fechaBloqueoDia || ""}
                                onChange={(e) => setFechaBloqueoDia(e.target.value)}
                                className="w-full rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
                            />

                            <button className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90">
                                Bloquear día
                            </button>
                        </form>
                    </div>
                </div>

                <div className="mt-8 rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
                    <h2 className="text-2xl font-semibold">Turnos agendados</h2>

                    {cargando ? (
                        <div className="mt-6 text-neutral-400">Cargando turnos...</div>
                    ) : turnosOrdenados.length === 0 ? (
                        <div className="mt-6 rounded-2xl border border-dashed border-neutral-700 bg-neutral-950 p-6 text-neutral-400">
                            No hay turnos agendados.
                        </div>
                    ) : (
                        <div className="mt-6 space-y-4">
                            {turnosOrdenados.map((turno) => (
                                <div
                                    key={turno.id}
                                    className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5"
                                >
                                    {editandoId === turno.id ? (
                                        <div className="grid gap-4 md:grid-cols-6">
                                            <input
                                                type="text"
                                                value={editNombre || ""}
                                                onChange={(e) => setEditNombre(e.target.value)}
                                                className="rounded-2xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-white"
                                            />
                                            <input
                                                type="tel"
                                                value={editTelefono || ""}
                                                onChange={(e) => setEditTelefono(e.target.value)}
                                                className="rounded-2xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-white"
                                            />
                                            <input
                                                type="date"
                                                value={editFechaISO || ""}
                                                onChange={(e) => setEditFechaISO(e.target.value)}
                                                className="rounded-2xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-white"
                                            />
                                            <select
                                                value={editHorario || ""}
                                                onChange={(e) => setEditHorario(e.target.value)}
                                                className="rounded-2xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-white"
                                            >
                                                <option value="">Horario</option>
                                                {horarios.map((hora) => (
                                                    <option key={hora} value={hora}>
                                                        {hora}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                value={editServicioId || ""}
                                                onChange={(e) => setEditServicioId(e.target.value)}
                                                className="rounded-2xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-white"
                                            >
                                                {servicios.map((servicio) => (
                                                    <option key={servicio.id} value={servicio.id}>
                                                        {servicio.nombre} ({servicio.duracion} min)
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="grid gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => guardarEdicion(turno.id)}
                                                    className="rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90"
                                                >
                                                    Guardar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={cancelarEdicion}
                                                    className="rounded-2xl border border-neutral-700 px-4 py-3 transition hover:border-neutral-500"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="grid gap-4 md:grid-cols-7 md:items-end">
                                            <div>
                                                <p className="text-sm text-neutral-400">Nombre</p>
                                                <p className="font-semibold">{turno.nombre}</p>
                                            </div>

                                            <div>
                                                <p className="text-sm text-neutral-400">Teléfono</p>
                                                <p className="font-semibold">{turno.telefono}</p>
                                            </div>

                                            <div>
                                                <p className="text-sm text-neutral-400">Fecha</p>
                                                <p className="font-semibold">{turno.fecha_texto}</p>
                                            </div>

                                            <div>
                                                <p className="text-sm text-neutral-400">Horario</p>
                                                <p className="font-semibold">{turno.horario}</p>
                                            </div>

                                            <div>
                                                <p className="text-sm text-neutral-400">Servicio</p>
                                                <p className="font-semibold">
                                                    {turno.servicio_nombre} ({turno.duracion} min)
                                                </p>
                                            </div>

                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => empezarEdicion(turno)}
                                                    className="w-full rounded-2xl border border-neutral-700 px-4 py-3 font-semibold transition hover:border-neutral-500"
                                                >
                                                    Editar
                                                </button>
                                            </div>

                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => marcarAtendido(turno.id)}
                                                    className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90"
                                                >
                                                    Atendido
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="mt-8 grid gap-8 lg:grid-cols-2">
                    <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-2xl font-semibold">Horarios bloqueados</h2>

                        {bloqueosOrdenados.length === 0 ? (
                            <div className="mt-6 rounded-2xl border border-dashed border-neutral-700 bg-neutral-950 p-6 text-neutral-400">
                                No hay horarios bloqueados.
                            </div>
                        ) : (
                            <div className="mt-6 space-y-4">
                                {bloqueosOrdenados.map((bloqueo) => (
                                    <div
                                        key={bloqueo.id}
                                        className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5"
                                    >
                                        <div className="grid gap-4 md:grid-cols-3 md:items-end">
                                            <div>
                                                <p className="text-sm text-neutral-400">Fecha</p>
                                                <p className="font-semibold">{bloqueo.fecha_texto}</p>
                                            </div>
                                            <div>
                                                <p className="text-sm text-neutral-400">Horario</p>
                                                <p className="font-semibold">{bloqueo.horario}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => desbloquearHorario(bloqueo.id)}
                                                className="rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90"
                                            >
                                                Desbloquear
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-2xl font-semibold">Días bloqueados</h2>

                        {bloqueosDiaOrdenados.length === 0 ? (
                            <div className="mt-6 rounded-2xl border border-dashed border-neutral-700 bg-neutral-950 p-6 text-neutral-400">
                                No hay días bloqueados.
                            </div>
                        ) : (
                            <div className="mt-6 space-y-4">
                                {bloqueosDiaOrdenados.map((bloqueo) => (
                                    <div
                                        key={bloqueo.id}
                                        className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5"
                                    >
                                        <div className="grid gap-4 md:grid-cols-2 md:items-end">
                                            <div>
                                                <p className="text-sm text-neutral-400">Fecha</p>
                                                <p className="font-semibold">{bloqueo.fecha_texto}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => desbloquearDia(bloqueo.id)}
                                                className="rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90"
                                            >
                                                Desbloquear día
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}