"use client";
import { useEffect, useState } from "react";
import {
  apiIniciarSesion, apiFinalizarSesion, apiListarAsistencias,
} from "@/lib/api-client";

type Dispositivo = { id: string; nombre: string; aula?: string | null };
type Curso = { id: string; nombre: string; aula?: string | null };
type Docente = { id: string; nombre: string; correo: string };
type Row = {
  id: string; rfid_crudo: string; estado: string; visto_en: string;
  alumno?: { nombre: string } | null;
  curso?: { nombre: string } | null;
  dispositivo?: { nombre: string; id: string } | null;
};

export default function UCASALPanel() {
  const [dispositivos, setDispositivos] = useState<Dispositivo[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [docentes, setDocentes] = useState<Docente[]>([]);
  const [dispositivoId, setDisp] = useState(""); const [cursoId, setCurso] = useState("");
  const [docenteId, setDoc] = useState(""); const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<string | null>(null); const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/categorias/dispositivos").then(r=>r.json()).then(setDispositivos);
    fetch("/api/categorias/docentes").then(r=>r.json()).then(setDocentes);
    load(); const t = setInterval(load, 3000); return ()=>clearInterval(t);
  }, []);
  useEffect(() => {
    if (!dispositivoId){ setCursos([]); setCurso(""); return; }
    fetch(`/api/categorias/cursos?dispositivoId=${encodeURIComponent(dispositivoId)}`)
      .then(r=>r.json()).then((cs:Curso[])=>{ setCursos(cs); if(cs.length===1) setCurso(cs[0].id); });
  }, [dispositivoId]);

  async function load(){ try{ setRows(await apiListarAsistencias() as any); }catch(e:any){ setMsg(e?.message); } }
  async function onIniciar(){
    if(!dispositivoId||!cursoId||!docenteId){ setMsg("Selecciona dispositivo, curso y docente."); return; }
    setLoading(true);
    try{ const r=await apiIniciarSesion({dispositivoId,cursoId,docenteId}); setMsg(`Sesión iniciada: ${r.sesionId}`); await load(); }
    catch(e:any){ setMsg("Error al iniciar: "+e?.message);} finally{ setLoading(false); }
  }
  async function onFinalizar(){
    if(!dispositivoId){ setMsg("Selecciona dispositivo."); return; }
    setLoading(true);
    try{ const r=await apiFinalizarSesion({dispositivoId}); setMsg(`Sesión finalizada (cerradas: ${r.cerradas})`); await load(); }
    catch(e:any){ setMsg("Error al finalizar: "+e?.message);} finally{ setLoading(false); }
  }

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
                options={dispositivos.map(d=>({value:d.id, label:`${d.nombre}${d.aula?` · ${d.aula}`:""}`}))}
              />
              <Select
                label="Curso (según aula)"
                value={cursoId}
                onChange={setCurso}
                disabled={!dispositivoId}
                placeholder="Selecciona curso…"
                options={cursos.map(c=>({value:c.id, label:`${c.nombre}${c.aula?` · ${c.aula}`:""}`}))}
              />
              <Select
                label="Docente"
                value={docenteId}
                onChange={setDoc}
                disabled={!cursoId}
                placeholder="Selecciona docente…"
                options={docentes.map(d=>({value:d.id, label:`${d.nombre} — ${d.correo}`}))}
              />
            </div>

            <div className="mt-4 flex gap-2">
              <BtnPrimary onClick={onIniciar} disabled={loading}>Iniciar sesión</BtnPrimary>
              <BtnGhost onClick={onFinalizar} disabled={loading||!dispositivoId}>Finalizar sesión</BtnGhost>
              {msg && <span className="text-sm text-u-navy/80 ml-2">{msg}</span>}
            </div>
          </div>
        </section>

        {/* Tarjeta tabla */}
        <section className="bg-white rounded-xl2 border border-u-gray-200 shadow-card">
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-u-navy">Asistencias (en vivo)</h2>
              <BtnGhost onClick={load}>Actualizar</BtnGhost>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-u-gray-200 bg-u-gray-50 text-u-navy/80">
                    <Th>Hora</Th><Th>Alumno</Th><Th>UID</Th><Th>Curso</Th><Th>Dispositivo</Th><Th>Estado</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r=>(
                    <tr key={r.id} className="border-b last:border-0 border-u-gray-100">
                      <Td>{new Date(r.visto_en).toLocaleString()}</Td>
                      <Td>{r.alumno?.nombre ?? "—"}</Td>
                      <Td className="font-mono">{r.rfid_crudo}</Td>
                      <Td>{r.curso?.nombre ?? "—"}</Td>
                      <Td>{r.dispositivo?.nombre ?? r.dispositivo?.id ?? "—"}</Td>
                      <Td>
                        <Badge estado={r.estado}/>
                      </Td>
                    </tr>
                  ))}
                  {rows.length===0 && (
                    <tr><Td colSpan={6} className="text-u-navy/60 py-6">Sin datos aún…</Td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/* ---------- UI Helpers (Tailwind) ---------- */
function Select(props: {
  label: string; value: string; onChange: (v:string)=>void;
  placeholder: string; options: {value:string;label:string}[]; disabled?: boolean;
}) {
  const {label,value,onChange,placeholder,options,disabled} = props;
  return (
    <div>
      <label className="block text-sm text-u-navy/80 mb-1">{label}</label>
      <select
        value={value}
        onChange={e=>onChange(e.target.value)}
        disabled={disabled}
        className="w-full rounded-xl border border-u-gray-200 bg-white px-3 py-2 shadow-sm
                   focus:outline-none focus:ring-2 focus:ring-u-blue/30 disabled:bg-u-gray-100"
      >
        <option value="">{placeholder}</option>
        {options.map(o=> <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
function BtnPrimary({children, ...p}:{children:React.ReactNode} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p}
      className={"rounded-xl bg-u-blue text-white px-4 py-2 hover:bg-u-navy transition disabled:opacity-50 "+(p.className??"")}
    >{children}</button>
  );
}
function BtnGhost({children, ...p}:{children:React.ReactNode} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p}
      className={"rounded-xl border border-u-gray-200 px-4 py-2 hover:bg-u-gray-50 transition disabled:opacity-50 "+(p.className??"")}
    >{children}</button>
  );
}
function Th({children}:{children:React.ReactNode}) {
  return <th className="py-2 pr-3 font-semibold">{children}</th>;
}
function Td({children, className="", ...p}:{children:React.ReactNode} & any) {
  return <td {...p} className={"py-2 pr-3 "+className}>{children}</td>;
}
function Badge({estado}:{estado:string}) {
  const map:any = {
    presente:     "bg-green-100 text-green-700",
    no_inscripto: "bg-yellow-100 text-yellow-700",
    invalido:     "bg-red-100 text-red-700",
    sin_sesion:   "bg-gray-200 text-gray-800",
  };
  return (
    <span className={"inline-flex items-center rounded-full px-2 py-0.5 text-xs "+(map[estado]||"bg-gray-100 text-gray-700")}>
      {estado}
    </span>
  );
}
