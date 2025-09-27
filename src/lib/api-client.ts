import { z } from "zod";
import { jsonFetch } from "./fetcher";
import * as S from "./zod-schemas";
import type {
    IniciarSesionDTO, IniciarSesionResp,
    FinalizarSesionDTO, FinalizarSesionResp,
    CrearAsistenciaDTO, CrearAsistenciaResp,
    Asistencia, Curso, Dispositivo, Alumno
} from "./types";

const base = ""; // mismo host (Next API)

/** Sesiones */
export async function apiIniciarSesion(dto: IniciarSesionDTO) {
    const data = await jsonFetch<unknown>(`${base}/api/sesiones/iniciar`, {
        method: "POST",
        body: JSON.stringify(dto),
    });
    return S.IniciarSesionResp.parse(data);
}

export async function apiFinalizarSesion(dto: FinalizarSesionDTO) {
    const data = await jsonFetch<unknown>(`${base}/api/sesiones/finalizar`, {
        method: "POST",
        body: JSON.stringify(dto),
    });
    return S.FinalizarSesionResp.parse(data);
}

/** Asistencias */
export async function apiCrearAsistencia(dto: CrearAsistenciaDTO) {
    const data = await jsonFetch<unknown>(`${base}/api/asistencias`, {
        method: "POST",
        body: JSON.stringify(dto),
    });
    return S.CrearAsistenciaResp.parse(data);
}

export async function apiListarAsistencias() {
    const data = await jsonFetch<unknown>(`${base}/api/asistencias`);
    // Si querés validar cada fila:
    const arr = z.array(S.Asistencia).safeParse(data);
    return arr.success ? arr.data : (data as Asistencia[]);
}

/** (Opcional) endpoints de catálogo */
export async function apiListarCursos() {
    return jsonFetch<Curso[]>(`${base}/api/cursos`);
}
export async function apiListarDispositivos() {
    return jsonFetch<Dispositivo[]>(`${base}/api/dispositivos`);
}
export async function apiListarAlumnos() {
    return jsonFetch<Alumno[]>(`${base}/api/alumnos`);
}
