"use client";

import type React from "react";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  apiIniciarSesion,
  apiPurgeInvalid,
  apiPurgeAll,
} from "@/lib/api-client";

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
  llegada: string | null;
};

/* ---------- Página ---------- */
export default function UCASALPanel() {
  // catálogos
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [docentes, setDocentes] = useState<Docente[]>([]);

  // selecciones
  const [dispositivoId, setDisp] = useState<string>("");
  const [cursoId, setCurso] = useState<string>("");
  const [docenteId, setDoc] = useState<string>("");

  // estados UI
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // modalidad
  const [enSesion, setEnSesion] = useState(false);

  // data live (durante la sesión)
  const [rows, setRows] = useState<LiveRow[]>([]);
  const timerRef = useRef<NodeJS.Timer | null>(null);

  // data resumen (después de cerrar)
  const [resumen, setResumen] = useState<ResumenRow[] | null>(null);
  const [orden, setOrden] = useState<"llegada" | "estado" | "alfabetico">(
    "llegada"
  );
  const [ordenDesc, setOrdenDesc] = useState(false);

  /* ---------- Carga de catálogos ---------- */
  useEffect(() => {
    fetch("/api/categorias/dispositivos")
      .then((r) => r.json())
      .then(setDispositivos)
      .catch(() => setMsg("No se pudieron cargar dispositivos"));

    fetch("/api/categorias/docentes")
      .then((r) => r.json())
      .then(setDocentes)
      .catch(() => setMsg("No se pudieron cargar docentes"));
  }, []);

  useEffect(() => {
    if (!dispositivoId) {
      setCursos([]);
      setCurso("");
      return;
    }
    fetch(
      `/api/categorias/cursos?dispositivoId=${encodeURIComponent(
        dispositivoId
      )}`
    )
      .then((r) => r.json())
      .then((cs: Curso[]) => {
        setCursos(cs);
        if (cs.length === 1) setCurso(cs[0].id);
      })
      .catch(() => setMsg("No se pudieron cargar cursos"));
  }, [dispositivoId]);

  /* ---------- Live del día (solo con sesión) ---------- */
  const loadDelDia = useMemo(
    () => async () => {
      if (!enSesion || !dispositivoId) return;
      try {
        const res = await fetch(
          `/api/asistencias/del-dia?dispositivoId=${encodeURIComponent(
            dispositivoId
          )}`,
          {
            cache: "no-store",
          }
        );
        const data = (await res.json()) as LiveRow[];
        setRows(data);
      } catch (e: any) {
        setMsg("Error cargando asistencias del día: " + e?.message);
      }
    },
    [enSesion, dispositivoId]
  );

  useEffect(() => {
    if (enSesion) {
      loadDelDia();
      timerRef.current = setInterval(loadDelDia, 3000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [enSesion, loadDelDia]);

  /* ---------- Acciones ---------- */
  async function onIniciar() {
    if (!dispositivoId || !cursoId || !docenteId) {
      setMsg("Selecciona dispositivo, curso y docente.");
      return;
    }
    setLoading(true);
    try {
      const r = await apiIniciarSesion({ dispositivoId, cursoId, docenteId });
      setMsg(`Sesión iniciada: ${r.sesionId}`);
      setResumen(null); // limpiar resumen anterior
      setEnSesion(true); // activar live del día
      await loadDelDia();
    } catch (e: any) {
      setMsg("Error al iniciar: " + e?.message);
    } finally {
      setLoading(false);
    }
  }

  async function onFinalizar() {
    if (!dispositivoId) {
      setMsg("Selecciona dispositivo.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/sesiones/finalizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dispositivoId }),
      });
      const data = await res.json();
      setMsg(`Sesión finalizada (cerradas: ${data.cerradas})`);
      setEnSesion(false);
      setRows([]); // sin live
      setResumen((data?.resumen ?? []) as ResumenRow[]);
    } catch (e: any) {
      setMsg("Error al finalizar: " + e?.message);
    } finally {
      setLoading(false);
    }
  }

  /* ---------- Ordenamiento del resumen ---------- */
  function getResumenOrdenado(): ResumenRow[] {
    if (!resumen) return [];
    const arr = [...resumen];
    if (orden === "estado") {
      arr.sort((a, b) => {
        if (a.estado_final === b.estado_final) return 0;
        const aVal = a.estado_final === "presente" ? 0 : 1;
        const bVal = b.estado_final === "presente" ? 0 : 1;
        return aVal - bVal;
      });
      if (ordenDesc) arr.reverse();
    } else if (orden === "alfabetico") {
      arr.sort((a, b) => a.alumno_nombre.localeCompare(b.alumno_nombre));
      if (ordenDesc) arr.reverse();
    } else {
      arr.sort((a, b) => {
        const ta = a.llegada
          ? new Date(a.llegada).getTime()
          : Number.MAX_SAFE_INTEGER;
        const tb = b.llegada
          ? new Date(b.llegada).getTime()
          : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      });
      if (ordenDesc) arr.reverse();
    }
    return arr;
  }

  /* ---------- Render ---------- */
  return (
    <div className="min-h-screen bg-gradient-to-br from-u-gray-50 via-white to-u-gray-100">
      <header className="bg-gradient-to-r from-u-red via-u-blue to-u-navy shadow-xl border-b-4 border-u-blue">
        <div className="mx-auto max-w-7xl px-6 py-6">
          <div className="flex items-center gap-5">
            <div className="h-16 w-16 rounded-2xl bg-white shadow-lg flex items-center justify-center transform hover:scale-105 transition-transform">
              <img
                src="/logo.png"
                alt="Logo de ElectroAsistencia"
                className="h-10 w-auto"
              />
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tight text-white drop-shadow-lg">
                Control Inteligente de Asistencia
              </h1>
              <p className="text-white/90 text-lg font-medium mt-1">
                Universidad Católica de Salta
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="bg-gradient-to-r from-u-blue to-u-navy text-white shadow-lg">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <p className="text-lg font-medium flex items-center gap-3">
            <span className="inline-block w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            Inicia la clase y visualiza asistencias en tiempo real
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-6 py-10 space-y-8">
        <section className="bg-white rounded-3xl border-2 border-u-gray-200 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-u-blue/5 to-u-red/5 px-8 py-6 border-b-2 border-u-gray-200">
            <h2 className="text-3xl font-bold text-u-navy flex items-center gap-3">
              <span className="inline-block w-3 h-8 bg-u-red rounded-full"></span>
              Sesión de Clase
            </h2>
          </div>

          <div className="p-8">
            <div className="grid gap-6 lg:grid-cols-3">
              <Select
                label="Dispositivo / Aula"
                value={dispositivoId}
                onChange={setDisp}
                placeholder="Selecciona dispositivo…"
                options={dispositivos.map((d) => ({
                  value: d.id,
                  label: `${d.nombre}${d.aula ? ` · ${d.aula}` : ""}`,
                }))}
              />
              <Select
                label="Curso (según aula)"
                value={cursoId}
                onChange={setCurso}
                disabled={!dispositivoId}
                placeholder="Selecciona curso…"
                options={cursos.map((c) => ({
                  value: c.id,
                  label: `${c.nombre}${c.aula ? ` · ${c.aula}` : ""}`,
                }))}
              />
              <Select
                label="Docente"
                value={docenteId}
                onChange={setDoc}
                disabled={!cursoId}
                placeholder="Selecciona docente…"
                options={docentes.map((d) => ({
                  value: d.id,
                  label: `${d.nombre} — ${d.correo}`,
                }))}
              />
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <BtnPrimary onClick={onIniciar} disabled={loading}>
                {loading ? "Procesando..." : "Iniciar sesión"}
              </BtnPrimary>
              <BtnSecondary
                onClick={onFinalizar}
                disabled={loading || !dispositivoId}
              >
                Finalizar sesión
              </BtnSecondary>
              <div className="flex gap-4">
                <BtnGhost
                  onClick={async () => {
                    if (!dispositivoId) {
                      setMsg("Selecciona dispositivo.");
                      return;
                    }
                    if (
                      !confirm(
                        "¿Borrar asistencias INVÁLIDAS de HOY de este dispositivo?"
                      )
                    )
                      return;
                    setLoading(true);
                    try {
                      const r = await apiPurgeInvalid({ dispositivoId });
                      setMsg(`Inválidas borradas: ${r.borradas}`);
                      if (enSesion) await loadDelDia();
                      else if (resumen)
                        setResumen(
                          resumen.filter((x) => x.estado_final !== "ausente")
                        );
                    } catch (e: any) {
                      setMsg("Error al borrar inválidas: " + e?.message);
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading || !dispositivoId}
                >
                  Borrar inválidas (hoy)
                </BtnGhost>

                <BtnGhost
                  onClick={async () => {
                    if (!dispositivoId) {
                      setMsg("Selecciona dispositivo.");
                      return;
                    }
                    if (
                      !confirm(
                        "⚠️ Esto borrará TODAS las asistencias de HOY de este dispositivo. ¿Continuar?"
                      )
                    )
                      return;
                    setLoading(true);
                    try {
                      const r = await apiPurgeAll({ dispositivoId });
                      setMsg(`Asistencias borradas: ${r.borradas}`);
                      if (enSesion) await loadDelDia();
                      else setResumen(null);
                    } catch (e: any) {
                      setMsg("Error al borrar asistencias: " + e?.message);
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading || !dispositivoId}
                >
                  Borrar asistencias (hoy)
                </BtnGhost>
              </div>
            </div>

            {msg && (
              <div className="mt-6 p-5 bg-u-blue/10 border-l-4 border-u-blue rounded-xl">
                <p className="text-u-navy font-medium text-lg">{msg}</p>
              </div>
            )}
          </div>
        </section>

        {resumen && (
          <section className="bg-white rounded-3xl border-2 border-u-gray-200 shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-u-blue/5 to-u-red/5 px-8 py-6 border-b-2 border-u-gray-200">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <h2 className="text-3xl font-bold text-u-navy flex items-center gap-3">
                  <span className="inline-block w-3 h-8 bg-u-red rounded-full"></span>
                  Resumen de Asistencia
                </h2>
                <div className="flex items-center gap-3">
                  <select
                    value={orden}
                    onChange={(e) => setOrden(e.target.value as any)}
                    className="rounded-xl border-2 border-u-gray-200 px-5 py-3 text-base font-medium bg-white hover:border-u-blue focus:border-u-blue focus:ring-4 focus:ring-u-blue/20 outline-none"
                  >
                    <option value="llegada">Orden de llegada</option>
                    <option value="estado">Estado</option>
                    <option value="alfabetico">Alfabético</option>
                  </select>
                  <button
                    className="rounded-xl border-2 border-u-gray-200 px-5 py-3 text-base font-medium hover:bg-u-gray-50 hover:border-u-blue"
                    onClick={() => setOrdenDesc((v) => !v)}
                    title="Invertir orden"
                  >
                    {ordenDesc ? "↓ Desc" : "↑ Asc"}
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-u-navy to-u-blue text-white">
                    <Th>Alumno</Th>
                    <Th>Estado</Th>
                    <Th>Llegada</Th>
                  </tr>
                </thead>
                <tbody>
                  {getResumenOrdenado().map((r, idx) => (
                    <tr
                      key={r.alumno_id}
                      className={`border-b border-u-gray-100 hover:bg-u-gray-50 ${
                        idx % 2 === 0 ? "bg-white" : "bg-u-gray-50/50"
                      }`}
                    >
                      <Td className="font-semibold text-u-navy">
                        {r.alumno_nombre}
                      </Td>
                      <Td>
                        <Badge estado={r.estado_final} />
                      </Td>
                      <Td className="font-mono text-u-navy/80">
                        {r.llegada
                          ? new Date(r.llegada).toLocaleTimeString("es-AR", {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })
                          : "—"}
                      </Td>
                    </tr>
                  ))}
                  {(!resumen || resumen.length === 0) && (
                    <tr>
                      <Td
                        colSpan={3}
                        className="text-center text-u-navy/60 py-12 text-xl"
                      >
                        Sin datos disponibles
                      </Td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!resumen && enSesion && (
          <section className="bg-white rounded-3xl border-2 border-u-gray-200 shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-u-blue/5 to-u-red/5 px-8 py-6 border-b-2 border-u-gray-200">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <h2 className="text-3xl font-bold text-u-navy flex items-center gap-3">
                  <span className="inline-block w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
                  Asistencias en Vivo
                </h2>
                <BtnSecondary onClick={loadDelDia}>🔄 Actualizar</BtnSecondary>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-u-navy to-u-blue text-white">
                    <Th>Hora</Th>
                    <Th>Alumno</Th>
                    <Th>UID</Th>
                    <Th>Curso</Th>
                    <Th>Dispositivo</Th>
                    <Th>Estado</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => (
                    <tr
                      key={r.id}
                      className={`border-b border-u-gray-100 hover:bg-u-gray-50 ${
                        idx % 2 === 0 ? "bg-white" : "bg-u-gray-50/50"
                      }`}
                    >
                      <Td className="font-mono text-u-navy/80">
                        {new Date(r.visto_en).toLocaleTimeString("es-AR", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </Td>
                      <Td className="font-semibold text-u-navy">
                        {r.alumno?.nombre ?? "—"}
                      </Td>
                      <Td className="font-mono text-sm text-u-navy/70">
                        {r.rfid_crudo}
                      </Td>
                      <Td className="text-u-navy/80">
                        {r.curso?.nombre ?? "—"}
                      </Td>
                      <Td className="text-u-navy/80">
                        {r.dispositivo?.nombre ?? r.dispositivo?.id ?? "—"}
                      </Td>
                      <Td>
                        <Badge estado={r.estado} />
                      </Td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <Td
                        colSpan={6}
                        className="text-center text-u-navy/60 py-12 text-xl"
                      >
                        Esperando registros de asistencia...
                      </Td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!resumen && !enSesion && (
          <section className="bg-gradient-to-br from-white to-u-gray-50 rounded-3xl border-2 border-dashed border-u-gray-200 shadow-xl">
            <div className="p-12 text-center">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-u-blue/10 mb-6">
                <span className="text-5xl">📋</span>
              </div>
              <h3 className="text-2xl font-bold text-u-navy mb-4">
                Comienza una nueva sesión
              </h3>
              <p className="text-lg text-u-navy/70 max-w-2xl mx-auto leading-relaxed">
                Selecciona el dispositivo, curso y docente en el panel superior.
                Luego presiona{" "}
                <span className="font-bold text-u-blue">Iniciar sesión</span>{" "}
                para comenzar a registrar las asistencias del día en tiempo
                real.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

/* ---------- UI Helpers (Tailwind) ---------- */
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
      <label className="block text-base font-bold text-u-navy mb-3">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full rounded-xl border-2 border-u-gray-200 bg-white px-5 py-4 text-base font-medium
                   shadow-sm hover:border-u-blue focus:border-u-blue focus:ring-4 focus:ring-u-blue/20 
                   outline-none disabled:bg-u-gray-100 disabled:cursor-not-allowed"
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
}: {
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={
        "rounded-xl bg-gradient-to-r from-u-blue to-u-navy text-white px-8 py-4 text-lg font-bold " +
        "shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 " +
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 " +
        (p.className ?? "")
      }
    >
      {children}
    </button>
  );
}

function BtnSecondary({
  children,
  ...p
}: {
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={
        "rounded-xl bg-gradient-to-r from-u-red to-[#c91d24] text-white px-8 py-4 text-lg font-bold " +
        "shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 " +
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 " +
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
}: {
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={
        "rounded-xl border-2 border-u-gray-200 bg-white px-8 py-4 text-lg font-semibold text-u-navy " +
        "hover:bg-u-gray-50 hover:border-u-blue shadow-md hover:shadow-lg " +
        "disabled:opacity-50 disabled:cursor-not-allowed " +
        (p.className ?? "")
      }
    >
      {children}
    </button>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="py-5 px-6 font-bold text-lg text-left">{children}</th>;
}

function Td({
  children,
  className = "",
  ...p
}: {
  children: React.ReactNode;
} & React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td {...p} className={"py-5 px-6 text-base " + className}>
      {children}
    </td>
  );
}

function Badge({ estado }: { estado: string }) {
  const map: Record<string, { bg: string; text: string; icon: string }> = {
    presente: { bg: "bg-green-100", text: "text-green-700", icon: "✓" },
    ausente: { bg: "bg-red-100", text: "text-red-700", icon: "✗" },
    no_inscripto: { bg: "bg-yellow-100", text: "text-yellow-700", icon: "⚠" },
    invalido: { bg: "bg-red-100", text: "text-red-700", icon: "✗" },
    sin_sesion: { bg: "bg-gray-200", text: "text-gray-800", icon: "—" },
  };

  const style = map[estado] || {
    bg: "bg-gray-100",
    text: "text-gray-700",
    icon: "?",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-base font-bold shadow-sm ${style.bg} ${style.text}`}
    >
      <span className="text-lg">{style.icon}</span>
      {estado}
    </span>
  );
}