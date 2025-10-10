import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const Schema = z.object({
  dispositivoId: z.string().min(1),
});

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0,0,0,0);
  return x;
}
function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23,59,59,999);
  return x;
}

export async function POST(req: Request) {
  const { dispositivoId } = Schema.parse(await req.json());

  // 1) Cerrar sesión activa (si existe) y obtener curso
  const sesion = await prisma.sesion.findFirst({
    where: { dispositivo_id: dispositivoId, fin_en: null },
    select: { id: true, curso_id: true },
  });

  const r = await prisma.sesion.updateMany({
    where: { dispositivo_id: dispositivoId, fin_en: null },
    data: { fin_en: new Date() },
  });

  // 2) Si no hay sesión activa, devolvemos sin resumen
  if (!sesion) {
    return NextResponse.json({ ok: true, cerradas: r.count, resumen: [] });
  }

  // 3) Armar resumen del día (presentes/ausentes) para ese curso
  const hoyIni = startOfDay(new Date());
  const hoyFin = endOfDay(new Date());

  // inscriptos activos al curso
  const inscriptos = await prisma.inscripcion.findMany({
    where: { curso_id: sesion.curso_id, estado: "activo" },
    select: { alumno: { select: { id: true, nombre: true } } },
  });

  // asistencias de hoy (presentes) en ese curso
  const asistenciasHoy = await prisma.asistencia.findMany({
    where: {
      curso_id: sesion.curso_id,
      visto_en: { gte: hoyIni, lte: hoyFin },
      estado: "presente",
    },
    select: { alumno_id: true, visto_en: true },
    orderBy: { visto_en: "asc" }, // orden de llegada
  });

  const presentesSet = new Set(asistenciasHoy.map(a => a.alumno_id!).filter(Boolean));

  // resumen: todos los inscriptos con su estado final
  const resumen = inscriptos.map(i => {
    const id = i.alumno.id;
    const presente = presentesSet.has(id);
    const llegada = asistenciasHoy.find(a => a.alumno_id === id)?.visto_en ?? null;
    return {
      alumno_id: id,
      alumno_nombre: i.alumno.nombre,
      estado_final: presente ? "presente" : "ausente",
      llegada, // útil para “orden de llegada”
    };
  });

  return NextResponse.json({ ok: true, cerradas: r.count, resumen });
}
