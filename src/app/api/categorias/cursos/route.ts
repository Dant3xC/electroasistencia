import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const dispositivoId = searchParams.get("dispositivoId");

    if (!dispositivoId) {
        const all = await prisma.curso.findMany({
            orderBy: { nombre: "asc" }, select: { id: true, nombre: true, aula: true }
        });
        return NextResponse.json(all);
    }

    const disp = await prisma.dispositivo.findUnique({
        where: { id: dispositivoId }, select: { aula: true }
    });

    const cursos = await prisma.curso.findMany({
        where: disp?.aula ? { aula: disp.aula } : undefined,
        orderBy: { nombre: "asc" },
        select: { id: true, nombre: true, aula: true },
    });

    return NextResponse.json(cursos);
}
