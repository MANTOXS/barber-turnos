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

type DiaCalendario = {
  fecha: Date;
  fechaISO: string;
  etiquetaCorta: string;
  etiquetaLarga: string;
};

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

const nombresDiasCortos = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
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

function formatearFechaISO(fecha: Date) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function normalizarFecha(fecha: Date) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

function sumarDias(fecha: Date, dias: number) {
  const copia = new Date(fecha);
  copia.setDate(copia.getDate() + dias);
  return copia;
}

function obtenerMartesDeSemana(fechaBase: Date) {
  const fecha = normalizarFecha(fechaBase);
  const dia = fecha.getDay();
  const diffHastaMartes = dia <= 2 ? 2 - dia : -(dia - 2);
  return sumarDias(fecha, diffHastaMartes);
}

function generarSemana(baseMartes: Date): DiaCalendario[] {
  return [0, 1, 2, 3, 4].map((offset) => {
    const fecha = sumarDias(baseMartes, offset);
    const diaSemana = fecha.getDay();
    const diaMes = fecha.getDate();
    const mes = nombresMeses[fecha.getMonth()];

    return {
      fecha,
      fechaISO: formatearFechaISO(fecha),
      etiquetaCorta: `${nombresDiasCortos[diaSemana]} ${diaMes}`,
      etiquetaLarga: `${nombresDiasLargos[diaSemana]} ${diaMes} de ${mes}`,
    };
  });
}

function crearFechaHora(fechaISO: string, horario: string) {
  const [anio, mes, dia] = fechaISO.split("-").map(Number);
  const [hora, minuto] = horario.split(":").map(Number);
  return new Date(anio, mes - 1, dia, hora, minuto, 0, 0);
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

export default function Home() {
  const [turnos, setTurnos] = useState<TurnoRow[]>([]);
  const [bloqueos, setBloqueos] = useState<BloqueoHorarioRow[]>([]);
  const [bloqueosDia, setBloqueosDia] = useState<BloqueoDiaRow[]>([]);

  const [offsetSemana, setOffsetSemana] = useState(0);
  const [fechaSeleccionadaISO, setFechaSeleccionadaISO] = useState("");
  const [servicioId, setServicioId] = useState(servicios[0].id);
  const [horarioSeleccionado, setHorarioSeleccionado] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [cargandoDatos, setCargandoDatos] = useState(true);

  const servicioSeleccionado = useMemo(
    () => servicios.find((s) => s.id === servicioId) || servicios[0],
    [servicioId]
  );

  async function cargarDatos() {
    setCargandoDatos(true);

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

    if (turnosRes.error) console.error("ERROR turnos:", turnosRes.error);
    if (bloqueosRes.error) console.error("ERROR bloqueos_horarios:", bloqueosRes.error);
    if (bloqueosDiaRes.error) console.error("ERROR bloqueos_dias:", bloqueosDiaRes.error);

    setTurnos((turnosRes.data as TurnoRow[]) || []);
    setBloqueos((bloqueosRes.data as BloqueoHorarioRow[]) || []);
    setBloqueosDia((bloqueosDiaRes.data as BloqueoDiaRow[]) || []);
    setCargandoDatos(false);
  }

  useEffect(() => {
    void cargarDatos();
  }, []);

  const martesBase = useMemo(() => {
    const hoy = new Date();
    const martesActual = obtenerMartesDeSemana(hoy);
    return sumarDias(martesActual, offsetSemana * 7);
  }, [offsetSemana]);

  const semanaActual = useMemo(() => generarSemana(martesBase), [martesBase]);

  const cumpleAnticipacion24h = (fechaISO: string, horario: string) => {
    const fechaTurno = crearFechaHora(fechaISO, horario);
    const ahora = new Date();
    const minimo = new Date(ahora.getTime() + 24 * 60 * 60 * 1000);
    return fechaTurno >= minimo;
  };

  const estaBloqueadoDia = (fechaISO: string) => {
    return bloqueosDia.some((b) => b.fecha_iso === fechaISO);
  };

  const estaBloqueadoHorario = (fechaISO: string, horario: string) => {
    return bloqueos.some((b) => b.fecha_iso === fechaISO && b.horario === horario);
  };

  const estaOcupadoPorTurno = (fechaISO: string, horario: string) => {
    return turnos.some((turno) => {
      if (turno.fecha_iso !== fechaISO) return false;
      const slots = obtenerSlotsDeDuracion(turno.horario, turno.duracion);
      return slots.includes(horario);
    });
  };

  const puedeEntrarServicio = (
    fechaISO: string,
    horarioInicio: string,
    duracion: number
  ) => {
    const slots = obtenerSlotsDeDuracion(horarioInicio, duracion);
    const ultimoSlot = slots[slots.length - 1];

    if (!horarios.includes(ultimoSlot)) return false;
    if (estaBloqueadoDia(fechaISO)) return false;

    for (const slot of slots) {
      if (!cumpleAnticipacion24h(fechaISO, slot)) return false;
      if (estaBloqueadoHorario(fechaISO, slot)) return false;
      if (estaOcupadoPorTurno(fechaISO, slot)) return false;
    }

    return true;
  };

  const diaTieneHorariosDisponibles = (fechaISO: string) => {
    return horarios.some((hora) =>
      puedeEntrarServicio(fechaISO, hora, servicioSeleccionado.duracion)
    );
  };

  useEffect(() => {
    if (semanaActual.length === 0) return;

    const fechaVisible = semanaActual.some(
      (dia) => dia.fechaISO === fechaSeleccionadaISO
    );

    if (!fechaVisible) {
      const primerDiaValido = semanaActual.find((dia) =>
        diaTieneHorariosDisponibles(dia.fechaISO)
      );

      setFechaSeleccionadaISO(
        primerDiaValido ? primerDiaValido.fechaISO : semanaActual[0].fechaISO
      );
      setHorarioSeleccionado("");
    }
  }, [
    semanaActual,
    fechaSeleccionadaISO,
    servicioSeleccionado.duracion,
    turnos,
    bloqueos,
    bloqueosDia,
  ]);

  const diaSeleccionado = useMemo(() => {
    return semanaActual.find((dia) => dia.fechaISO === fechaSeleccionadaISO) || null;
  }, [semanaActual, fechaSeleccionadaISO]);

  async function reservarTurno(e: React.FormEvent) {
    e.preventDefault();
    setMensaje("");

    if (!nombre.trim() || !telefono.trim() || !diaSeleccionado || !horarioSeleccionado) {
      setMensaje("Completá nombre, teléfono, servicio, día y horario.");
      return;
    }

    if (
      !puedeEntrarServicio(
        diaSeleccionado.fechaISO,
        horarioSeleccionado,
        servicioSeleccionado.duracion
      )
    ) {
      setMensaje("Ese horario no está disponible para ese servicio.");
      return;
    }

    setCargando(true);

    const nuevoTurno = {
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      fecha_iso: diaSeleccionado.fechaISO,
      fecha_texto: diaSeleccionado.etiquetaLarga,
      horario: horarioSeleccionado,
      servicio_id: servicioSeleccionado.id,
      servicio_nombre: servicioSeleccionado.nombre,
      duracion: servicioSeleccionado.duracion,
    };

    const { error } = await supabase.from("turnos").insert([nuevoTurno]);

    if (error) {
      console.error("SUPABASE INSERT ERROR:", error);
      setMensaje(`No se pudo reservar el turno: ${error.message}`);
      setCargando(false);
      return;
    }

    await cargarDatos();

    setMensaje(
      `Turno reservado para ${diaSeleccionado.etiquetaLarga} a las ${horarioSeleccionado}.`
    );
    setNombre("");
    setTelefono("");
    setHorarioSeleccionado("");
    setCargando(false);
  }

  const rangoSemanaTexto = `${semanaActual[0]?.etiquetaLarga ?? ""} al ${semanaActual[semanaActual.length - 1]?.etiquetaLarga ?? ""
    }`;

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-10">
          <span className="mb-4 inline-block rounded-full border border-neutral-700 px-4 py-1 text-sm text-neutral-300">
            Barbería · Reserva online
          </span>

          <h1 className="text-4xl font-bold leading-tight md:text-5xl">
            Reservá tu turno
            <span className="block text-neutral-400">con calendario dinámico</span>
          </h1>

          <p className="mt-4 max-w-2xl text-neutral-300">
            Elegí la semana, el día, el servicio y después un horario disponible.
          </p>
        </div>

        <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Calendario</h2>
              <p className="mt-1 text-sm text-neutral-400">{rangoSemanaTexto}</p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setOffsetSemana((prev) => Math.max(prev - 1, 0));
                  setHorarioSeleccionado("");
                  setMensaje("");
                }}
                disabled={offsetSemana === 0}
                className="rounded-2xl border border-neutral-700 px-4 py-2 text-sm transition hover:border-neutral-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Semana anterior
              </button>

              <button
                type="button"
                onClick={() => {
                  setOffsetSemana((prev) => prev + 1);
                  setHorarioSeleccionado("");
                  setMensaje("");
                }}
                className="rounded-2xl border border-neutral-700 px-4 py-2 text-sm transition hover:border-neutral-500"
              >
                Semana siguiente
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-5">
            {semanaActual.map((dia) => {
              const deshabilitado =
                estaBloqueadoDia(dia.fechaISO) ||
                !diaTieneHorariosDisponibles(dia.fechaISO);
              const seleccionado = fechaSeleccionadaISO === dia.fechaISO;

              return (
                <button
                  key={dia.fechaISO}
                  type="button"
                  disabled={deshabilitado}
                  onClick={() => {
                    setFechaSeleccionadaISO(dia.fechaISO);
                    setHorarioSeleccionado("");
                    setMensaje("");
                  }}
                  className={`rounded-2xl border p-4 text-left transition ${deshabilitado
                      ? "cursor-not-allowed border-neutral-800 bg-neutral-800 text-neutral-500"
                      : seleccionado
                        ? "border-white bg-white text-black"
                        : "border-neutral-700 bg-neutral-950 text-white hover:border-neutral-500"
                    }`}
                >
                  <p className="text-sm opacity-80">
                    {nombresDiasCortos[dia.fecha.getDay()]}
                  </p>
                  <p className="mt-1 text-lg font-semibold">{dia.fecha.getDate()}</p>
                  <p className="mt-1 text-sm">{nombresMeses[dia.fecha.getMonth()]}</p>
                  {estaBloqueadoDia(dia.fechaISO) && (
                    <p className="mt-3 text-xs">Día bloqueado</p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
            <h3 className="text-2xl font-semibold">Elegí el servicio</h3>
            <div className="mt-4 grid gap-3">
              {servicios.map((servicio) => {
                const seleccionado = servicio.id === servicioId;
                return (
                  <button
                    key={servicio.id}
                    type="button"
                    onClick={() => {
                      setServicioId(servicio.id);
                      setHorarioSeleccionado("");
                      setMensaje("");
                    }}
                    className={`rounded-2xl border p-4 text-left transition ${seleccionado
                        ? "border-white bg-white text-black"
                        : "border-neutral-700 bg-neutral-950 text-white hover:border-neutral-500"
                      }`}
                  >
                    <p className="font-semibold">{servicio.nombre}</p>
                    <p className="mt-1 text-sm opacity-80">{servicio.duracion} minutos</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
            <h3 className="text-2xl font-semibold">Horarios</h3>
            <p className="mt-2 text-sm text-neutral-400">
              {diaSeleccionado
                ? `Disponibles para ${diaSeleccionado.etiquetaLarga}`
                : "Seleccioná un día"}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {diaSeleccionado ? (
                horarios.map((hora) => {
                  const noDisponible24h = !cumpleAnticipacion24h(
                    diaSeleccionado.fechaISO,
                    hora
                  );
                  const bloqueadoDia = estaBloqueadoDia(diaSeleccionado.fechaISO);
                  const bloqueadoHora = estaBloqueadoHorario(diaSeleccionado.fechaISO, hora);
                  const disponibleServicio = puedeEntrarServicio(
                    diaSeleccionado.fechaISO,
                    hora,
                    servicioSeleccionado.duracion
                  );
                  const seleccionado = horarioSeleccionado === hora;

                  let texto = hora;
                  if (bloqueadoDia || bloqueadoHora) texto = "Bloqueado";
                  else if (noDisponible24h) texto = "No disponible";
                  else if (!disponibleServicio) texto = "Ocupado";

                  const deshabilitado =
                    bloqueadoDia || bloqueadoHora || noDisponible24h || !disponibleServicio;

                  return (
                    <button
                      key={hora}
                      type="button"
                      disabled={deshabilitado}
                      onClick={() => {
                        setHorarioSeleccionado(hora);
                        setMensaje("");
                      }}
                      className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${deshabilitado
                          ? "cursor-not-allowed border-neutral-800 bg-neutral-800 text-neutral-500"
                          : seleccionado
                            ? "border-white bg-white text-black"
                            : "border-neutral-700 bg-neutral-950 text-white hover:border-neutral-500"
                        }`}
                    >
                      {texto}
                    </button>
                  );
                })
              ) : (
                <p className="text-neutral-400">Seleccioná un día primero.</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-neutral-800 bg-neutral-900 p-6">
          <h3 className="text-2xl font-semibold">Confirmar turno</h3>
          <p className="mt-2 text-sm text-neutral-400">
            Completá tus datos para reservar.
          </p>

          <form onSubmit={reservarTurno} className="mt-6 grid gap-4 md:grid-cols-2">
            <input
              type="text"
              placeholder="Nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
            />

            <input
              type="tel"
              placeholder="Teléfono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="rounded-2xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-white"
            />

            <div className="md:col-span-2 rounded-2xl border border-neutral-800 bg-neutral-950 p-4 text-sm text-neutral-300">
              <p>
                <span className="font-semibold text-white">Servicio:</span>{" "}
                {servicioSeleccionado.nombre}
              </p>
              <p className="mt-1">
                <span className="font-semibold text-white">Día:</span>{" "}
                {diaSeleccionado?.etiquetaLarga || "No seleccionado"}
              </p>
              <p className="mt-1">
                <span className="font-semibold text-white">Horario:</span>{" "}
                {horarioSeleccionado || "No seleccionado"}
              </p>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={cargando || cargandoDatos}
                className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cargando ? "Reservando..." : "Confirmar turno"}
              </button>
            </div>
          </form>

          {mensaje && (
            <div className="mt-5 rounded-2xl border border-emerald-700 bg-emerald-950 px-4 py-3 text-sm text-emerald-300">
              {mensaje}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}