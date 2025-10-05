// src/lib/api-client.ts
import { z } from "zod";
import { jsonFetch } from "./fetcher";
import * as S from "./zod-schemas";
import type {
    IniciarSesionDTO, IniciarSesionResp,
    FinalizarSesionDTO, FinalizarSesionResp,
    CrearAsistenciaDTO, CrearAsistenciaResp,
    Asistencia, Curso, Dispositivo, Alumno, Docente
} from "./types";

const base = ""; // mismo host (Next API)

/* -------------------- Sesiones -------------------- */
export async function apiIniciarSesion(dto: IniciarSesionDTO) {
    const data = await jsonFetch<unknown>(`${base}/api/sesiones/iniciar`, {
        method: "POST",
        body: JSON.stringify(dto),
    });
    // valida fuerte; si tu Zod difiere, ajusta S.IniciarSesionResp
    return (S.IniciarSesionResp.parse(data) as IniciarSesionResp);
}

export async function apiFinalizarSesion(dto: FinalizarSesionDTO) {
    const data = await jsonFetch<unknown>(`${base}/api/sesiones/finalizar`, {
        method: "POST",
        body: JSON.stringify(dto),
    });

    // Intento validar con Zod; si falla, devuelvo el shape esperado mínimo
    const parsed = S.FinalizarSesionResp.safeParse(data);
    if (parsed.success) return parsed.data as FinalizarSesionResp;

    // Fallback mínimo (por si aún no actualizaste el schema de Zod)
    // Esperamos { ok: boolean; cerradas: number; resumen?: ResumenRow[] }
    return data as FinalizarSesionResp;
}

/* -------------------- Asistencias -------------------- */
export async function apiCrearAsistencia(dto: CrearAsistenciaDTO) {
    const data = await jsonFetch<unknown>(`${base}/api/asistencias`, {
        method: "POST",
        body: JSON.stringify(dto),
    });
    const parsed = S.CrearAsistenciaResp.safeParse(data);
    return parsed.success ? (parsed.data as CrearAsistenciaResp) : (data as CrearAsistenciaResp);
}

/** (LEGACY) Últimas asistencias globales – se mantiene por compatibilidad */
export async function apiListarAsistencias() {
    const data = await jsonFetch<unknown>(`${base}/api/asistencias`);
    const arr = z.array(S.Asistencia).safeParse(data);
    return arr.success ? arr.data : (data as Asistencia[]);
}

/** NUEVO: asistencias SOLO del día y SOLO del curso de la sesión activa del dispositivo */
export async function apiListarAsistenciasDelDia(dispositivoId: string) {
    const url = `${base}/api/asistencias/del-dia?dispositivoId=${encodeURIComponent(dispositivoId)}`;
    const data = await jsonFetch<unknown>(url);

    // Si definiste un esquema más específico, cámbialo por S.AsistenciaDelDia
    const arr = z.array(S.Asistencia).safeParse(data);
    return arr.success ? arr.data : (data as Asistencia[]);
}

/* -------------------- Catálogos (categorías) -------------------- */
export async function apiListarDispositivos() {
    return jsonFetch<Dispositivo[]>(`${base}/api/categorias/dispositivos`);
}

export async function apiListarCursosPorDispositivo(dispositivoId: string) {
    const url = `${base}/api/categorias/cursos?dispositivoId=${encodeURIComponent(dispositivoId)}`;
    return jsonFetch<Curso[]>(url);
}

export async function apiListarDocentes(cursoId?: string) {
    const url = cursoId
        ? `${base}/api/categorias/docentes?cursoId=${encodeURIComponent(cursoId)}`
        : `${base}/api/categorias/docentes`;
    return jsonFetch<Docente[]>(url);
}

// para eliminar asistencias inválidas o todas
export async function apiPurgeInvalid(params: { dispositivoId?: string; cursoId?: string; todo?: boolean } = {}) {
    const q = new URLSearchParams();
    if (params.dispositivoId) q.set("dispositivoId", params.dispositivoId);
    if (params.cursoId) q.set("cursoId", params.cursoId);
    if (params.todo) q.set("todo", "1");
    const res = await fetch(`/api/asistencias/purge-invalid?${q.toString()}`, { method: "DELETE" });
    return res.json() as Promise<{ ok: boolean; borradas: number }>;
}

export async function apiPurgeAll(params: { dispositivoId?: string; cursoId?: string; todo?: boolean } = {}) {
    const q = new URLSearchParams();
    if (params.dispositivoId) q.set("dispositivoId", params.dispositivoId);
    if (params.cursoId) q.set("cursoId", params.cursoId);
    if (params.todo) q.set("todo", "1");
    const res = await fetch(`/api/asistencias/purge-all?${q.toString()}`, { method: "DELETE" });
    return res.json() as Promise<{ ok: boolean; borradas: number }>;
}

