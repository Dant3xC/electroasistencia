import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function endOfDay(d: Date) { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; }

export async function DELETE(req: Request) {
    const { searchParams } = new URL(req.url);
    const todo = searchParams.get("todo") === "1";              // borrar histórico completo
    const dispositivoId = searchParams.get("dispositivoId");    // opcional
    const cursoId = searchParams.get("cursoId");                // opcional

    const where: any = { estado: "invalido" };

    if (!todo) {
        where.visto_en = { gte: startOfDay(new Date()), lte: endOfDay(new Date()) };
    }
    if (dispositivoId) where.dispositivo_id = dispositivoId;
    if (cursoId) where.curso_id = cursoId;

    const res = await prisma.asistencia.deleteMany({ where });
    return NextResponse.json({ ok: true, borradas: res.count });
}
