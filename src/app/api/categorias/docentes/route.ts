import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const cursoId = searchParams.get("cursoId");

    if (!cursoId) {
        const all = await prisma.docente.findMany({
            orderBy: { nombre: "asc" },
            select: { id: true, nombre: true, correo: true },
        });
        return NextResponse.json(all);
    }

    const rows = await prisma.docenteCurso.findMany({
        where: { curso_id: cursoId },
        select: { docente: { select: { id: true, nombre: true, correo: true } } },
        orderBy: { docente: { nombre: "asc" } },
    });

    return NextResponse.json(rows.map(r => r.docente));
}
