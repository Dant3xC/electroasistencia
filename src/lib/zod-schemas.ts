import { z } from "zod";

/** === Comunes === */
export const UUID = z.string().uuid().or(z.string().min(1));
export const FechaISO = z.string().datetime().or(z.date());

/** === DTOs entrada API === */
export const IniciarSesionDTO = z.object({
    dispositivoId: z.string().min(1),
    cursoId: z.string().min(1),
    docenteId: z.string().min(1),
});

export const FinalizarSesionDTO = z.object({
    dispositivoId: z.string().min(1),
});

export const CrearAsistenciaDTO = z.object({
    uid: z.string().min(1),
    dispositivoId: z.string().min(1),
    ts: z.number().optional(), // epoch ms
});

/** === Respuestas API === */
export const OkResponse = z.object({ ok: z.literal(true) }).passthrough();
export const ErrorResponse = z.object({ ok: z.literal(false) }).passthrough();

export const IniciarSesionResp = OkResponse.extend({
    sesionId: z.string().min(1),
});

export const FinalizarSesionResp = OkResponse.extend({
    cerradas: z.number(),
});

export const CrearAsistenciaResp = z.union([
    z.object({ ok: z.literal(true), estado: z.literal("presente"), id: z.string().min(1) }),
    z.object({
        ok: z.literal(false),
        estado: z.enum(["sin_sesion", "invalido", "no_inscripto"]),
        id: z.string().min(1),
    }),
]);

/** === Entidades para listar === */
export const Alumno = z.object({
    id: z.string(),
    nombre: z.string(),
    dni: z.string().nullable().optional(),
    rfid_uid: z.string(),
    creado_en: FechaISO,
});

export const Curso = z.object({
    id: z.string(),
    nombre: z.string(),
    aula: z.string().nullable().optional(),
    creado_en: FechaISO,
});

export const Dispositivo = z.object({
    id: z.string(),
    nombre: z.string(),
    aula: z.string().nullable().optional(),
    creado_en: FechaISO,
});

export const Asistencia = z.object({
    id: z.string(),
    alumno_id: z.string().nullable(),
    curso_id: z.string().nullable(),
    dispositivo_id: z.string().nullable(),
    visto_en: FechaISO,
    rfid_crudo: z.string(),
    estado: z.enum(["presente", "tarde", "no_inscripto", "invalido", "sin_sesion"]),
});

export const Docente = z.object({
    id: z.string(),
    nombre: z.string(),
    email: z.string().email().nullable().optional(),
    creado_en: FechaISO,
});