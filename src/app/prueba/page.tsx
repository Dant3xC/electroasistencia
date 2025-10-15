// UCASALPanel.tsx
// Este archivo es una versión estática del diseño original.
// Se han eliminado los hooks, las llamadas a API, los estados de sesión y la lógica de ordenamiento.
// Solo quedan los componentes y datos de ejemplo (hardcodeados) para mostrar el diseño final.

/* 🚫 Se eliminan las importaciones dinámicas y de API. */
// import { apiIniciarSesion, apiFinalizarSesion, apiPurgeInvalid, apiPurgeAll } from "@/lib/api-client";
// import { useEffect, useMemo, useRef, useState } from "react";
"use client";
/* ---------- Tipos (Mantenidos para contexto) ---------- */
type Dispositivo = { id: string; nombre: string; aula?: string | null };
type Curso = { id: string; nombre: string; aula?: string | null };
type Docente = { id: string; nombre: string; correo: string };

type LiveRow = {
  id: string;
  rfid_crudo: string;
  estado: string;
  visto_en: string;
  alumno?: { id: string; nombre: string } | null;
  curso?: { id: string; nombre: string } | null;
  dispositivo?: { id: string; nombre: string } | null;
};

type ResumenRow = {
  alumno_id: string;
  alumno_nombre: string;
  estado_final: "presente" | "ausente";
  llegada: string | null; // para orden de llegada
};

/* ---------- Datos Estáticos / Mock Data ---------- */

const mockDispositivos: Dispositivo[] = [
  { id: "d1", nombre: "Lectora Aula Magna", aula: "AM" },
  { id: "d2", nombre: "Lectora Lab B", aula: "LB-305" },
];

const mockCursos: Curso[] = [
  { id: "c1", nombre: "Programación Avanzada", aula: "AM" },
  { id: "c2", nombre: "Redes y Servidores", aula: "LB-305" },
];

const mockDocentes: Docente[] = [
  { id: "t1", nombre: "Dr. Juan Pérez", correo: "jperez@ucasal.edu.ar" },
  { id: "t2", nombre: "Msc. Ana Gómez", correo: "agomez@ucasal.edu.ar" },
];

const mockResumen: ResumenRow[] = [
  { alumno_id: "a1", alumno_nombre: "García, Luis", estado_final: "presente", llegada: "2023-10-09T18:05:00Z" },
  { alumno_id: "a2", alumno_nombre: "Fernández, Martina", estado_final: "presente", llegada: "2023-10-09T18:08:30Z" },
  { alumno_id: "a3", alumno_nombre: "Alvarez, Sofía", estado_final: "ausente", llegada: null },
  { alumno_id: "a4", alumno_nombre: "Rodríguez, Pablo", estado_final: "presente", llegada: "2023-10-09T18:06:15Z" },
  { alumno_id: "a5", alumno_nombre: "Sánchez, Elías", estado_final: "ausente", llegada: null },
];

const mockLiveRows: LiveRow[] = [
    {
        id: 'r1',
        rfid_crudo: '01A2B3C4',
        estado: 'presente',
        visto_en: new Date(Date.now() - 120000).toISOString(),
        alumno: { id: 'a1', nombre: 'García, Luis' },
        curso: { id: 'c1', nombre: 'Programación Avanzada' },
        dispositivo: { id: 'd1', nombre: 'Lectora Aula Magna' },
    },
    {
        id: 'r2',
        rfid_crudo: 'D5E6F7G8',
        estado: 'no_inscripto',
        visto_en: new Date(Date.now() - 90000).toISOString(),
        alumno: null,
        curso: { id: 'c1', nombre: 'Programación Avanzada' },
        dispositivo: { id: 'd1', nombre: 'Lectora Aula Magna' },
    },
    {
        id: 'r3',
        rfid_crudo: 'H9I0J1K2',
        estado: 'presente',
        visto_en: new Date(Date.now() - 45000).toISOString(),
        alumno: { id: 'a4', nombre: 'Rodríguez, Pablo' },
        curso: { id: 'c1', nombre: 'Programación Avanzada' },
        dispositivo: { id: 'd1', nombre: 'Lectora Aula Magna' },
    },
];


/* ---------- Página Estática ---------- */

// Definimos si queremos mostrar la vista de "Live" o "Resumen"
// Solo una debe ser true para simular un estado post-interacción.
const SIMULAR_EN_SESION = false; // Muestra la vista "Asistencias de hoy (en vivo)"
const SIMULAR_RESUMEN = true;  // Muestra la vista "Resumen (presentes / ausentes)"


export default function UCASALPanel() {
  // Los siguientes estados son solo placeholders.
  const dispositivoId = SIMULAR_EN_SESION ? "d1" : SIMULAR_RESUMEN ? "d1" : "";
  const cursoId = SIMULAR_EN_SESION ? "c1" : SIMULAR_RESUMEN ? "c1" : "";
  const docenteId = SIMULAR_EN_SESION ? "t1" : SIMULAR_RESUMEN ? "t1" : "";
  const loading = false;
  const msg = SIMULAR_RESUMEN ? "Sesión finalizada (cerradas: 1)" : SIMULAR_EN_SESION ? "Sesión iniciada: S-123456" : null;
  
  // Datos a usar según la simulación
  const enSesion = SIMULAR_EN_SESION;
  const resumen = SIMULAR_RESUMEN ? mockResumen : null;
  const rows = SIMULAR_EN_SESION ? mockLiveRows : [];
  
  // Variables estáticas para la simulación de ordenamiento (sin efecto real)
  const orden: "llegada" | "estado" | "alfabetico" = "llegada";
  const ordenDesc = false;

  // Función estática para simular el orden (solo se aplica la lógica de ordenamiento sin UI)
  function getResumenOrdenado(): ResumenRow[] {
    if (!resumen) return [];
    // En la versión estática, simplemente retornamos los datos mockeados.
    // La lógica de ordenamiento se simula en los datos hardcodeados para el ejemplo.
    return resumen.sort((a, b) => {
        // Simulación: Ordenar los presentes por llegada y los ausentes al final.
        const ta = a.llegada ? new Date(a.llegada).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.llegada ? new Date(b.llegada).getTime() : Number.MAX_SAFE_INTEGER;
        return ta - tb;
    });
  }

  // Las funciones onIniciar, onFinalizar, y loadDelDia se eliminan/vacían.
  const staticAction = () => alert("Acción estática: ¡Esto no hace nada en el backend!");

  /* ---------- Render ---------- */
  return (
    <div>
      {/* Barra superior roja */}
      <header className="bg-u-red text-white">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-4">
          <div className="h-8 w-8 rounded-full bg-white/95 flex items-center justify-center">
            <span className="text-u-red font-bold">E</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Electroasistencia · UCASAL</h1>
        </div>
      </header>

      {/* Cinta azul */}
      <div className="bg-u-blue text-white/90">
        <div className="mx-auto max-w-6xl px-4 py-2 text-sm">
          Inicia la clase y visualiza asistencias en vivo.
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        {/* Tarjeta sesión */}
        <section className="bg-white rounded-xl2 border border-u-gray-200 shadow-card">
          <div className="p-5">
            <h2 className="text-lg font-semibold text-u-navy mb-3">Sesión de clase</h2>

            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                label="Dispositivo / Aula"
                value={dispositivoId}
                onChange={() => {}} // Estático
                placeholder="Selecciona dispositivo…"
                options={mockDispositivos.map((d) => ({
                  value: d.id,
                  label: `${d.nombre}${d.aula ? ` · ${d.aula}` : ""}`,
                }))}
              />
              <Select
                label="Curso (según aula)"
                value={cursoId}
                onChange={() => {}} // Estático
                disabled={!dispositivoId}
                placeholder="Selecciona curso…"
                options={mockCursos.map((c) => ({
                  value: c.id,
                  label: `${c.nombre}${c.aula ? ` · ${c.aula}` : ""}`,
                }))}
              />
              <Select
                label="Docente"
                value={docenteId}
                onChange={() => {}} // Estático
                disabled={!cursoId}
                placeholder="Selecciona docente…"
                options={mockDocentes.map((d) => ({
                  value: d.id,
                  label: `${d.nombre} — ${d.correo}`,
                }))}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <BtnPrimary onClick={staticAction} disabled={loading}>
                Iniciar sesión
              </BtnPrimary>
              <BtnGhost onClick={staticAction} disabled={loading || !dispositivoId}>
                Finalizar sesión
              </BtnGhost>
              {/* NUEVOS */}
              <BtnGhost onClick={staticAction} disabled={loading || !dispositivoId}>
                Borrar inválidas (hoy)
              </BtnGhost>
              <BtnGhost onClick={staticAction} disabled={loading || !dispositivoId}>
                Borrar asistencias (hoy)
              </BtnGhost>
              {msg && <span className="text-sm text-u-navy/80 ml-2">{msg}</span>}
            </div>
          </div>
        </section>

        {/* Vista resumen (tras finalizar) */}
        {resumen && (
          <section className="bg-white rounded-xl2 border border-u-gray-200 shadow-card">
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-u-navy">Resumen (presentes / ausentes)</h2>
                <div className="flex items-center gap-2">
                  <select
                    value={orden}
                    onChange={() => {}} // Estático
                    className="rounded-lg border border-u-gray-200 px-3 py-1"
                  >
                    <option value="llegada">Orden de llegada</option>
                    <option value="estado">Estado</option>
                    <option value="alfabetico">Alfabético</option>
                  </select>
                  <button
                    className="rounded-lg border border-u-gray-200 px-3 py-1 hover:bg-u-gray-50"
                    onClick={() => {}} // Estático
                    title="Invertir orden"
                  >
                    {ordenDesc ? "Desc" : "Asc"}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-u-gray-200 bg-u-gray-50 text-u-navy/80">
                      <Th>Alumno</Th>
                      <Th>Estado</Th>
                      <Th>Llegada</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {getResumenOrdenado().map((r) => (
                      <tr key={r.alumno_id} className="border-b last:border-0 border-u-gray-100">
                        <Td>{r.alumno_nombre}</Td>
                        <Td>
                          <span
                            className={
                              "inline-flex items-center rounded-full px-2 py-0.5 text-xs " +
                              (r.estado_final === "presente"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700")
                            }
                          >
                            {r.estado_final}
                          </span>
                        </Td>
                        <Td>
                          {r.llegada
                            ? new Date(r.llegada).toLocaleTimeString("es-AR", {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                                timeZone: 'UTC' // Se usa UTC ya que el mock es ISO String.
                              })
                            : "—"}
                        </Td>
                      </tr>
                    ))}
                    {(!resumen || resumen.length === 0) && (
                      <tr>
                        <Td colSpan={3} className="text-u-navy/60 py-6">
                          Sin datos.
                        </Td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Vista live (solo si hay sesión) */}
        {!resumen && enSesion && (
          <section className="bg-white rounded-xl2 border border-u-gray-200 shadow-card">
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-u-navy">Asistencias de hoy (en vivo)</h2>
                <BtnGhost onClick={staticAction}>Actualizar</BtnGhost>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-u-gray-200 bg-u-gray-50 text-u-navy/80">
                      <Th>Hora</Th>
                      <Th>Alumno</Th>
                      <Th>UID</Th>
                      <Th>Curso</Th>
                      <Th>Dispositivo</Th>
                      <Th>Estado</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="border-b last:border-0 border-u-gray-100">
                        <Td>{new Date(r.visto_en).toLocaleTimeString("es-AR", { timeZone: 'UTC' })}</Td>
                        <Td>{r.alumno?.nombre ?? "—"}</Td>
                        <Td className="font-mono">{r.rfid_crudo}</Td>
                        <Td>{r.curso?.nombre ?? "—"}</Td>
                        <Td>{r.dispositivo?.nombre ?? r.dispositivo?.id ?? "—"}</Td>
                        <Td>
                          <Badge estado={r.estado} />
                        </Td>
                      </tr>
                    ))}
                    {rows.length === 0 && (
                      <tr>
                        <Td colSpan={6} className="text-u-navy/60 py-6">
                          Sin registros aún…
                        </Td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Mensaje por defecto si no hay sesión ni resumen */}
        {!resumen && !enSesion && (
          <section className="bg-white rounded-xl2 border border-u-gray-200 shadow-card">
            <div className="p-5 text-u-navy/70">
              Selecciona dispositivo, curso y docente. Luego presiona <b>Iniciar sesión</b> para ver las asistencias del día.
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

/* ---------- UI Helpers (Tailwind) - Se mantienen para la estructura de componentes ---------- */
function Select(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) {
  const { label, value, onChange, placeholder, options, disabled } = props;
  return (
    <div>
      <label className="block text-sm text-u-navy/80 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full rounded-xl border border-u-gray-200 bg-white px-3 py-2 shadow-sm
                   focus:outline-none focus:ring-2 focus:ring-u-blue/30 disabled:bg-u-gray-100"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function BtnPrimary({
  children,
  ...p
}: { children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={
        "rounded-xl bg-u-blue text-white px-4 py-2 hover:bg-u-navy transition disabled:opacity-50 " +
        (p.className ?? "")
      }
    >
      {children}
    </button>
  );
}

function BtnGhost({
  children,
  ...p
}: { children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={
        "rounded-xl border border-u-gray-200 px-4 py-2 hover:bg-u-gray-50 transition disabled:opacity-50 " +
        (p.className ?? "")
      }
    >
      {children}
    </button>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="py-2 pr-3 font-semibold">{children}</th>;
}

function Td({
  children,
  className = "",
  ...p
}: { children: React.ReactNode } & React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td {...p} className={"py-2 pr-3 " + className}>
      {children}
    </td>
  );
}

function Badge({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    presente: "bg-green-100 text-green-700",
    no_inscripto: "bg-yellow-100 text-yellow-700",
    invalido: "bg-red-100 text-red-700",
    sin_sesion: "bg-gray-200 text-gray-800",
  };
  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs " +
        (map[estado] || "bg-gray-100 text-gray-700")
      }
    >
      {estado}
    </span>
  );
}