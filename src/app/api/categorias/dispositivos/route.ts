import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    const rows = await prisma.dispositivo.findMany({
        orderBy: { nombre: "asc" },
        select: { id: true, nombre: true, aula: true },
    });
    return NextResponse.json(rows);
}
