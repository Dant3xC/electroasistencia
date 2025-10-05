"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  apiIniciarSesion,
  apiFinalizarSesion,
  apiPurgeInvalid, apiPurgeAll,
} from "@/lib/api-client";

/* ---------- Tipos ---------- */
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
  const [orden, setOrden] = useState<"llegada" | "estado" | "alfabetico">("llegada");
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
    fetch(`/api/categorias/cursos?dispositivoId=${encodeURIComponent(dispositivoId)}`)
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
          `/api/asistencias/del-dia?dispositivoId=${encodeURIComponent(dispositivoId)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as LiveRow[];
        setRows(data);
      } catch (e: any) {
        setMsg("Error cargando asistencias del día: " + e?.message);
      }
    },
    [enSesion, dispositivoId]
  );

  // interval refresco solo en sesión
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
      setResumen(null);    // limpiar resumen anterior
      setEnSesion(true);   // activar live del día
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
      // presente primero (Asc) o ausente primero (Desc)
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
      // llegada: null al final
      arr.sort((a, b) => {
        const ta = a.llegada ? new Date(a.llegada).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.llegada ? new Date(b.llegada).getTime() : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      });
      if (ordenDesc) arr.reverse();
    }
    return arr;
  }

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

            <div className="mt-4 flex flex-wrap gap-2">
              <BtnPrimary onClick={onIniciar} disabled={loading}>
                Iniciar sesión
              </BtnPrimary>
              <BtnGhost onClick={onFinalizar} disabled={loading || !dispositivoId}>
                Finalizar sesión
              </BtnGhost>
              {/* NUEVOS: solo habilitados si hay dispositivo seleccionado */}
          <BtnGhost
            onClick={async () => {
              if (!dispositivoId) { setMsg("Selecciona dispositivo."); return; }
              if (!confirm("¿Borrar asistencias INVÁLIDAS de HOY de este dispositivo?")) return;
              setLoading(true);
              try {
                const r = await apiPurgeInvalid({ dispositivoId }); // hoy por defecto
                setMsg(`Inválidas borradas: ${r.borradas}`);
                // refresca la vista actual
                if (enSesion) await loadDelDia();
                else if (resumen) setResumen(resumen.filter(x => x.estado_final !== "ausente")); // opcional
              } catch (e: any) { setMsg("Error al borrar inválidas: " + e?.message); }
              finally { setLoading(false); }
            }}
            disabled={loading || !dispositivoId}
          >
            Borrar inválidas (hoy)
          </BtnGhost>

          <BtnGhost
            onClick={async () => {
              if (!dispositivoId) { setMsg("Selecciona dispositivo."); return; }
              if (!confirm("⚠️ Esto borrará TODAS las asistencias de HOY de este dispositivo. ¿Continuar?")) return;
              setLoading(true);
              try {
                const r = await apiPurgeAll({ dispositivoId }); // hoy por defecto
                setMsg(`Asistencias borradas: ${r.borradas}`);
                if (enSesion) await loadDelDia(); else setResumen(null);
              } catch (e: any) { setMsg("Error al borrar asistencias: " + e?.message); }
              finally { setLoading(false); }
            }}
            disabled={loading || !dispositivoId}
          >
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
                    onChange={(e) => setOrden(e.target.value as any)}
                    className="rounded-lg border border-u-gray-200 px-3 py-1"
                  >
                    <option value="llegada">Orden de llegada</option>
                    <option value="estado">Estado</option>
                    <option value="alfabetico">Alfabético</option>
                  </select>
                  <button
                    className="rounded-lg border border-u-gray-200 px-3 py-1 hover:bg-u-gray-50"
                    onClick={() => setOrdenDesc((v) => !v)}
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
                        <Td>{r.llegada ? new Date(r.llegada).toLocaleTimeString() : "—"}</Td>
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
                <BtnGhost onClick={loadDelDia}>Actualizar</BtnGhost>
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
                        <Td>{new Date(r.visto_en).toLocaleString()}</Td>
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
