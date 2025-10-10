import { z } from "zod";
import * as S from "./zod-schemas";

export type IniciarSesionDTO = z.infer<typeof S.IniciarSesionDTO>;
export type FinalizarSesionDTO = z.infer<typeof S.FinalizarSesionDTO>;
export type CrearAsistenciaDTO = z.infer<typeof S.CrearAsistenciaDTO>;

export type IniciarSesionResp = z.infer<typeof S.IniciarSesionResp>;
export type FinalizarSesionResp = z.infer<typeof S.FinalizarSesionResp>;
export type CrearAsistenciaResp = z.infer<typeof S.CrearAsistenciaResp>;

export type Alumno = z.infer<typeof S.Alumno>;
export type Curso = z.infer<typeof S.Curso>;
export type Dispositivo = z.infer<typeof S.Dispositivo>;
export type Asistencia = z.infer<typeof S.Asistencia>;
export type Docente = z.infer<typeof S.Docente>;