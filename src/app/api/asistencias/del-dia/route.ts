import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function endOfDay(d: Date) { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; }

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const dispositivoId = searchParams.get("dispositivoId");
    if (!dispositivoId) return NextResponse.json([], { status: 200 });

    const sesion = await prisma.sesion.findFirst({
        where: { dispositivo_id: dispositivoId, fin_en: null },
        select: { curso_id: true },
    });
    if (!sesion) return NextResponse.json([], { status: 200 });

    const hoyIni = startOfDay(new Date());
    const hoyFin = endOfDay(new Date());

    const filas = await prisma.asistencia.findMany({
        where: {
            curso_id: sesion.curso_id,
            visto_en: { gte: hoyIni, lte: hoyFin },
        },
        orderBy: { visto_en: "asc" }, // orden de llegada
        select: {
            id: true,
            rfid_crudo: true,
            estado: true,
            visto_en: true,
            alumno: { select: { id: true, nombre: true } },
            curso: { select: { id: true, nombre: true } },
            dispositivo: { select: { id: true, nombre: true } },
        },
    });

    return NextResponse.json(filas);
}
